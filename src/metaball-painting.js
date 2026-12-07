import { PaintingGame, BOARD_SIZE, FIELD_THRESHOLD, gamePalette, shapeNames, targetContour, targetContains, fieldAt, contribution } from './metaball-game.js?v=2';
import { createMobileMetaballs } from './mobile-metaballs.js?v=16';

export function createMetaballPainting() {
  const game = new PaintingGame();
  const element = document.createElement('section');
  element.className = 'metaball-painting';
  element.setAttribute('aria-label', 'metaball painting game');
  element.innerHTML = `
    <header class="paint-heading">
      <div><h2 class="paint-title" tabindex="-1">metaball painting</h2><p>hold a little. let go at just the right moment.</p></div>
      <div class="paint-round">round <span data-round>01</span></div>
    </header>
    <div class="paint-workspace">
      <div class="paint-main">
        <div class="paint-board-wrap">
          <canvas class="paint-board" tabindex="0" role="img" aria-label="Precision circle game. Press and hold to grow a ball, then release to score. Arrow keys move the aim; hold Space to grow."></canvas>
          <span class="paint-board-tag" aria-hidden="true">one circle. one chance.</span>
          <span class="paint-hold-hint" aria-hidden="true">press + hold</span>
          <span class="paint-board-result" hidden aria-hidden="true"></span>
        </div>
        <p class="paint-instruction" data-instruction>Press the center of the outline. Hold to grow, then release when the edges meet.</p>
        <div class="paint-actions">
          <button type="button" data-action="retry">try again</button>
          <button type="button" data-action="undo" hidden>undo ball</button>
          <button type="button" data-action="finish" hidden>score painting</button>
          <button type="button" data-action="next">next circle <span aria-hidden="true">↗</span></button>
        </div>
      </div>
      <aside class="paint-controls" aria-label="game settings and score">
        <fieldset class="paint-modes"><legend>pick your game</legend>
          <button type="button" data-mode="precision" aria-pressed="true"><span>01 · precision</span><small>one ball. a perfect fit.</small></button>
          <button type="button" data-mode="shapes" aria-pressed="false"><span>02 · fill a shape</span><small>make a little mess.</small></button>
        </fieldset>
        <div class="paint-shape-settings" hidden>
          <label for="paint-shape">outline</label>
          <select id="paint-shape">${Object.entries(shapeNames).map(([id, name]) => `<option value="${id}" ${id === 'square' ? 'selected' : ''}>${name}</option>`).join('')}</select>
          <fieldset class="paint-ball-modes"><legend>ball allowance</legend>
            <label><input type="radio" name="paint-allowance" value="endless" checked> endless</label>
            <label><input type="radio" name="paint-allowance" value="limited"> limited</label>
          </fieldset>
        </div>
        <div class="paint-score" aria-label="score">
          <span data-score-label>your match</span>
          <div class="paint-score-value"><output data-score>—</output><span data-grade>?</span></div>
          <p data-verdict>Make your first mark.</p>
          <div class="paint-score-details" hidden><span data-coverage></span><span data-spill></span></div>
        </div>
        <div class="paint-stats"><span data-balls>1 ball per round</span><span data-best>best · —</span></div>
        <label class="paint-difference" hidden><input type="checkbox" data-difference> show gaps + overspill</label>
        <details class="paint-help"><summary>a little help</summary>
          <p>Hold anywhere inside the board to grow a ball. Its center stays where you started. Let go to place it.</p>
          <p>In precision, you get one ball. In shape mode, nearby balls melt together. Try filling the bigger areas first, then work toward the edges.</p>
          <p>The score is the area you matched divided by all the area covered by either the target or your paint. Empty gaps and paint outside the outline both lower your score.</p>
          <p>Keyboard: arrow keys move your aim (Shift for smaller steps). Hold Space or Enter to grow; release to place. Escape cancels a growing ball. Undo or try again any time.</p>
        </details>
      </aside>
    </div>
    <p class="paint-status" role="status" aria-live="polite"></p>`;
  const canvas = element.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const $ = (selector) => element.querySelector(selector);
  const score = $('[data-score]'), grade = $('[data-grade]');
  const instruction = $('[data-instruction]');
  const status = $('.paint-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fallback = document.createElement('canvas');
  const fallbackCtx = fallback.getContext('2d');
  const fieldResolution = 280;
  fallback.width = fallback.height = fieldResolution;
  let gpu, active = false, frame, pointerId, keyboardHold = false, keyboardAim = false;
  let aim = { x: 320, y: 320 }, theme, colors, dirty = true, cpuKey = '', now = 0;
  let bests = {};
  try {
    const saved = JSON.parse(localStorage.getItem('portfolio-painting-bests-v1'));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      bests = Object.fromEntries(Object.entries(saved).filter(([, score]) => Number.isFinite(score) && score >= 0 && score <= 100));
    }
  } catch { /* Scores are optional. */ }
  function bestKey() { return game.mode === 'precision' ? 'precision' : `${game.shape}:${game.ballMode}`; }
  function saveBest() {
    if (!game.result) return;
    const key = bestKey();
    if (game.result.percent > (bests[key] || 0)) {
      bests[key] = game.result.percent;
      try { localStorage.setItem('portfolio-painting-bests-v1', JSON.stringify(bests)); } catch { /* Private browsing. */ }
    }
  }
  function syncTheme() {
    theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    const style = getComputedStyle(document.documentElement);
    colors = gamePalette.map(({ name, rgb }) => {
      const color = style.getPropertyValue(`--letter-${name}`).trim();
      return /^#[0-9a-f]{6}$/i.test(color) ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) : rgb;
    });
    cpuKey = ''; committedKey = ''; dirty = true;
  }
  function announce(text) { status.textContent = text; }
  function readout() {
    const result = game.result || game.previewScore;
    const shapes = game.mode === 'shapes';
    element.dataset.mode = game.mode;
    element.dataset.scored = String(!!game.result);
    element.dataset.holding = String(!!game.active);
    $('[data-round]').textContent = String(game.round).padStart(2, '0');
    element.querySelectorAll('[data-mode]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.mode === game.mode)));
    $('.paint-shape-settings').hidden = !shapes;
    $('#paint-shape').value = game.shape;
    $('[data-action="undo"]').hidden = !shapes;
    $('[data-action="undo"]').disabled = !game.balls.length || !!game.active;
    $('[data-action="finish"]').hidden = !shapes;
    $('[data-action="finish"]').disabled = !game.balls.length || !!game.result || !!game.active;
    $('[data-action="next"]').firstChild.textContent = shapes ? 'next shape ' : 'next circle ';
    $('[data-score-label]').textContent = game.result ? 'final match' : shapes && result ? 'match so far' : 'your match';
    score.textContent = result ? `${result.percent.toFixed(1)}%` : '—';
    grade.textContent = game.result?.grade || '?';
    $('.paint-board-result').hidden = !game.result;
    $('.paint-board-result').textContent = game.result ? `${game.result.percent.toFixed(1)}% · ${game.result.grade}` : '';
    $('.paint-score-details').hidden = !result;
    $('[data-coverage]').textContent = result ? `${result.coverage.toFixed(0)}% filled` : '';
    $('[data-spill]').textContent = result ? `${result.spill.toFixed(0)}% overspill` : '';
    const balls = game.balls.length;
    $('[data-balls]').textContent = !shapes ? '1 ball per round' : game.ballMode === 'endless' ? `${balls} ${balls === 1 ? 'ball' : 'balls'} · no limit` : `${balls} / ${game.limit} balls used`;
    $('[data-best]').textContent = `best · ${Number.isFinite(bests[bestKey()]) ? `${bests[bestKey()].toFixed(1)}%` : '—'}`;
    $('.paint-difference').hidden = !game.result;
    if (!game.result) $('[data-difference]').checked = false;
    $('.paint-board-tag').textContent = shapes ? `${shapeNames[game.shape]} · ${game.ballMode === 'endless' ? 'endless' : `${game.limit} balls`}` : 'one circle. one chance.';
    $('.paint-hold-hint').textContent = $('[data-difference]').checked ? 'blue = gaps · pink = overspill' : game.active ? 'release to place' : game.result ? 'try another?' : 'press + hold';
    canvas.setAttribute('aria-label', `${shapes ? `${shapeNames[game.shape]} outline, ${game.ballMode === 'endless' ? 'unlimited' : game.limit} balls` : 'Precision circle game'}. Press and hold to grow; release to place. Keyboard: arrows to aim, hold Space to grow.`);
    if (game.result) {
      const p = game.result.percent;
      $('[data-verdict]').textContent = p >= 98 ? 'Ridiculously good.' : p >= 90 ? 'A very steady hand.' : p >= 80 ? 'Nicely done.' : p >= 65 ? 'Getting there.' : p >= 40 ? 'A promising little blob.' : 'Room for another try.';
      if (shapes) instruction.textContent = 'The outline is scored. Try again, undo a ball, or move on to the next shape.';
      else {
        const error = game.result.centerError;
        instruction.textContent = error < 2 && Math.abs(game.result.sizeError) < 2 ? 'Right on the mark. Can you do it twice?' : `${error < 2 ? 'Almost perfectly centered' : `Center was ${error.toFixed(1)} points off`}. ${Math.abs(game.result.sizeError) < 2 ? 'Size was almost exact.' : game.result.sizeError > 0 ? 'A little too big—release sooner.' : 'A little too small—hold a bit longer.'}`;
      }
    } else {
      $('[data-verdict]').textContent = game.active ? 'Trust your timing.' : result ? 'Keep going, or score it.' : 'Make your first mark.';
      instruction.textContent = shapes ? 'Hold to grow a ball. Release to place it. Fill the outline, then score your painting.' : 'Press the center of the outline. Hold to grow, then release when the edges meet.';
    }
  }
  function traceTarget() {
    const points = targetContour(game.target);
    ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
  }
  let baseFields, workingFields, cpuImage, committedKey = '';
  function cpuPaint(balls) {
    const geometry = (items) => items.map((b) => `${b.x},${b.y},${b.r.toFixed(2)},${b.colorIndex}`).join('|');
    const key = theme + '|' + geometry(balls);
    if (key !== cpuKey) {
      cpuKey = key;
      const n = fieldResolution, scale = n / BOARD_SIZE;
      if (!baseFields) {
        baseFields = Array.from({ length: 4 }, () => new Float32Array(n * n));
        workingFields = Array.from({ length: 4 }, () => new Float32Array(n * n));
        cpuImage = fallbackCtx.createImageData(n, n);
      }
      const accumulate = (items, fields) => {
        const [values, red, green, blue] = fields;
        for (const ball of items) {
          const color = colors[ball.colorIndex];
          const left = Math.max(0, Math.floor((ball.x - ball.r * 2) * scale)), right = Math.min(n, Math.ceil((ball.x + ball.r * 2) * scale));
          const top = Math.max(0, Math.floor((ball.y - ball.r * 2) * scale)), bottom = Math.min(n, Math.ceil((ball.y + ball.r * 2) * scale));
          for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
            const value = contribution((x + .5) / scale, (y + .5) / scale, ball), i = y * n + x;
            values[i] += value; red[i] += color[0] * value; green[i] += color[1] * value; blue[i] += color[2] * value;
          }
        }
      };
      // Beyond the GPU's batch size, endless mode still has no ball limit.
      // Cache placed paint; each hold adds only the one ball currently growing.
      const baseKey = theme + '|' + geometry(game.balls);
      if (baseKey !== committedKey) {
        committedKey = baseKey; baseFields.forEach((field) => field.fill(0));
        accumulate(game.balls, baseFields);
      }
      workingFields.forEach((field, i) => field.set(baseFields[i]));
      if (game.active) accumulate([game.active], workingFields);
      const [values, red, green, blue] = workingFields;
      cpuImage.data.fill(0);
      for (let i = 0; i < values.length; i++) {
        const value = values[i]; if (!value) continue;
        const edge = Math.max(0, Math.min(1, (value - FIELD_THRESHOLD) * 70 + .5));
        if (!edge) continue;
        const grain = (((i * 1103515245 + 12345) >>> 16) % 19 - 9);
        cpuImage.data[i * 4] = Math.max(0, Math.min(255, red[i] / value + grain));
        cpuImage.data[i * 4 + 1] = Math.max(0, Math.min(255, green[i] / value + grain));
        cpuImage.data[i * 4 + 2] = Math.max(0, Math.min(255, blue[i] / value + grain));
        cpuImage.data[i * 4 + 3] = edge * 185;
      }
      fallbackCtx.putImageData(cpuImage, 0, 0);
    }
    ctx.drawImage(fallback, 0, 0, BOARD_SIZE, BOARD_SIZE);
  }

  function paint() {
    if (!active || !canvas.width) return;
    const ratio = canvas.width / BOARD_SIZE;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const dark = theme === 'dark';
    ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    ctx.fillStyle = dark ? '#242924' : '#f2e9dd'; ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    ctx.fillStyle = dark ? '#e6dfd21b' : '#28272416';
    for (let y = 32; y < BOARD_SIZE; y += 32) for (let x = 32; x < BOARD_SIZE; x += 32) {
      ctx.fillRect(x - 2, y - .4, 4, .8); ctx.fillRect(x - .4, y - 2, .8, 4);
    }
    traceTarget(); ctx.fillStyle = dark ? '#e6dfd208' : '#28272405'; ctx.fill();
    const balls = game.active ? [...game.balls, game.active] : game.balls;
    if (balls.length) {
      const circles = balls.map((b) => ({ renderX: b.x, renderY: b.y, renderRadius: b.r, start: 0, wobblePhase: 0, rgb: colors[b.colorIndex] }));
      const drawn = gpu?.draw(ctx, circles, { width: BOARD_SIZE, height: BOARD_SIZE, now, liquid: 1, ripple: 0, rippleTime: 0, motion: true, opacity: .73, composite: 'source-over', settings: { circleDuration: 1, liquidRippleAmplitude: 0, circleGrainFPS: 12, circleGrain: 14 } });
      if (!drawn) cpuPaint(balls);
    }
    if ($('[data-difference]').checked && game.result) {
      // Paint actual gaps and actual overspill, using the scoring field.
      const n = 220, difference = fallbackCtx.createImageData(n, n);
      const contour = targetContour(game.target);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const px = (x + .5) / n * BOARD_SIZE, py = (y + .5) / n * BOARD_SIZE;
        const inside = targetContains(px, py, game.target, contour);
        const painted = fieldAt(px, py, game.balls) >= FIELD_THRESHOLD;
        if (inside === painted) continue;
        const i = (y * n + x) * 4;
        const color = inside ? [80, 145, 200] : [205, 68, 102];
        difference.data[i] = color[0]; difference.data[i + 1] = color[1]; difference.data[i + 2] = color[2]; difference.data[i + 3] = 140;
      }
      const diagnostic = document.createElement('canvas'); diagnostic.width = diagnostic.height = n;
      diagnostic.getContext('2d').putImageData(difference, 0, 0);
      ctx.drawImage(diagnostic, 0, 0, BOARD_SIZE, BOARD_SIZE);
    }
    traceTarget(); ctx.strokeStyle = dark ? '#f4ebda' : '#332e29'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.stroke(); ctx.setLineDash([]);
    if (game.mode === 'precision') {
      ctx.globalAlpha = .55; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(game.target.x - 5, game.target.y); ctx.lineTo(game.target.x + 5, game.target.y);
      ctx.moveTo(game.target.x, game.target.y - 5); ctx.lineTo(game.target.x, game.target.y + 5); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (keyboardAim && !game.result) {
      ctx.strokeStyle = dark ? '#fff' : '#171c17'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(aim.x, aim.y, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(aim.x - 12, aim.y); ctx.lineTo(aim.x + 12, aim.y); ctx.moveTo(aim.x, aim.y - 12); ctx.lineTo(aim.x, aim.y + 12); ctx.stroke();
    }
    dirty = false;
  }
  function tick(time) {
    frame = undefined;
    if (!active || document.hidden) return;
    now = time;
    if (game.active) { game.grow(time); dirty = true; }
    if (dirty) paint();
    if (game.active) frame = requestAnimationFrame(tick);
  }
  function schedule() { if (active && frame === undefined && !document.hidden) frame = requestAnimationFrame(tick); }
  function resize() {
    const width = canvas.getBoundingClientRect().width;
    if (!width) return;
    const size = Math.round(width * Math.min(window.devicePixelRatio || 1, 2));
    if (canvas.width !== size || canvas.height !== size) { canvas.width = size; canvas.height = size; dirty = true; }
    schedule();
  }
  function releaseCapture() {
    const id = pointerId; pointerId = undefined;
    if (id !== undefined && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  }
  function cancelHold() {
    game.cancel(); keyboardHold = false; releaseCapture();
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined; dirty = true; readout(); schedule();
  }
  function afterRelease(time) {
    if (!game.release(time)) return;
    keyboardHold = false; releaseCapture(); saveBest(); readout(); dirty = true; schedule();
    if (game.result) announce(`${game.result.percent.toFixed(1)} percent. Grade ${game.result.grade}. ${$('[data-verdict]').textContent}`);
    else announce(`${game.balls.length} balls placed. Match so far: ${game.previewScore.percent.toFixed(1)} percent.`);
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (!active || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault(); event.stopPropagation(); keyboardAim = false;
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * BOARD_SIZE;
    const y = (event.clientY - bounds.top) / bounds.height * BOARD_SIZE;
    if (!game.begin(x, y, performance.now())) {
      if (game.result) announce('This round is scored. Choose try again or next.');
      return;
    }
    pointerId = event.pointerId;
    try { canvas.setPointerCapture(event.pointerId); } catch { cancelHold(); return; }
    readout(); dirty = true; schedule();
  });
  canvas.addEventListener('pointerup', (event) => {
    if (event.pointerId !== pointerId) return;
    event.preventDefault(); event.stopPropagation(); afterRelease(performance.now());
  });
  canvas.addEventListener('pointercancel', (event) => { if (event.pointerId === pointerId) cancelHold(); });
  canvas.addEventListener('lostpointercapture', () => { if (pointerId !== undefined) cancelHold(); });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('dragstart', (event) => event.preventDefault());
  canvas.addEventListener('selectstart', (event) => event.preventDefault());
  // Safari must see this policy before a hold begins. Pointer capture handles
  // releases outside the board; these guards suppress callout/scroll gestures.
  for (const type of ['touchstart', 'touchmove']) canvas.addEventListener(type, (event) => {
    if (event.touches.length > 1) cancelHold();
    if (event.cancelable) event.preventDefault(); event.stopPropagation();
  }, { passive: false });
  canvas.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', 'Escape'].includes(event.key)) { event.preventDefault(); event.stopPropagation(); }
    if (event.key === 'Escape') { cancelHold(); return; }
    if (event.key.startsWith('Arrow') && !game.active) {
      keyboardAim = true; const step = event.shiftKey ? 1 : 8;
      aim.x = Math.max(0, Math.min(BOARD_SIZE, aim.x + (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0)));
      aim.y = Math.max(0, Math.min(BOARD_SIZE, aim.y + (event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0)));
      dirty = true; schedule();
    }
    if ((event.key === ' ' || event.key === 'Enter') && !event.repeat && !game.active && active) {
      keyboardAim = true; keyboardHold = game.begin(aim.x, aim.y, performance.now()); readout(); dirty = true; schedule();
    }
  });
  canvas.addEventListener('keyup', (event) => {
    if (keyboardHold && (event.key === ' ' || event.key === 'Enter')) { event.preventDefault(); afterRelease(performance.now()); }
  });
  canvas.addEventListener('blur', () => { if (game.active) cancelHold(); });
  window.addEventListener('blur', () => { if (game.active) cancelHold(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelHold(); else schedule(); });
  function fresh(settings, next = false) {
    cancelHold();
    if (settings) game.configure(settings);
    else if (next) game.next();
    else game.reset();
    aim = { x: 320, y: 320 }; cpuKey = ''; readout(); dirty = true; schedule();
  }
  element.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => fresh({ mode: button.dataset.mode })));
  $('#paint-shape').addEventListener('change', (event) => fresh({ shape: event.target.value }));
  element.querySelectorAll('[name="paint-allowance"]').forEach((radio) => radio.addEventListener('change', () => fresh({ ballMode: radio.value })));
  $('[data-action="retry"]').addEventListener('click', () => fresh());
  $('[data-action="next"]').addEventListener('click', () => fresh(null, true));
  $('[data-action="undo"]').addEventListener('click', () => { cancelHold(); game.undo(); readout(); dirty = true; schedule(); announce('Last ball removed.'); });
  $('[data-action="finish"]').addEventListener('click', () => { if (game.finish()) { saveBest(); readout(); dirty = true; schedule(); announce(`${game.result.percent.toFixed(1)} percent. Grade ${game.result.grade}.`); } });
  $('[data-difference]').addEventListener('change', () => { readout(); dirty = true; schedule(); });
  document.addEventListener('portfolio-theme-change', () => { syncTheme(); schedule(); });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);
  syncTheme(); readout();
  return {
    element, game,
    start() { active = true; if (gpu === undefined) gpu = createMobileMetaballs(); syncTheme(); resize(); dirty = true; schedule(); },
    stop() { active = false; game.cancel(); keyboardHold = false; releaseCapture(); if (frame !== undefined) cancelAnimationFrame(frame); frame = undefined; readout(); },
  };
}
