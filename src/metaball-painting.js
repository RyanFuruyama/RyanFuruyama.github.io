import { PaintingGame, fieldOutline, targetContains, pulseStrength, BOARD_SIZE } from './metaball-game.js?v=16';
import { createPaintingLayer } from './grid.js?v=191';
import { addSettingsLink, icon, playHeader, playAbout, playChoice, selectChoice, nextPlayColor, crayonFilter } from './play-ui.js?v=5';

function action(name, label, path) {
  return `<button class="play-action" type="button" data-action="${name}" aria-label="${label}" title="${label}">${icon(`<path d="${path}"/>`)}</button>`;
}

function celebrate() {
  const shower = document.createElement('div');
  shower.className = 'paint-confetti';
  shower.setAttribute('aria-hidden', 'true');
  document.body.append(shower);
  const count = Math.min(220, Math.max(80, Math.round(innerWidth * innerHeight / 6500)));
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.style.left = `${(i + Math.random()) / count * 100}%`;
    piece.style.background = `var(--letter-${nextPlayColor()})`;
    shower.append(piece);
    const drift = (Math.random() - .5) * 160;
    const phase = Math.random() * 2 * Math.PI;
    const sway = 8 + Math.random() * 26;
    const turns = 1 + Math.random() * 2;
    const spin = (Math.random() - .5) * 1440;
    const tumble = 360 + Math.random() * 840;
    const size = .65 + Math.random() * .6;
    const frames = Array.from({ length: 21 }, (_, index) => {
      const t = index / 20;
      const x = drift * t + sway * Math.sin(phase + t * turns * 2 * Math.PI);
      return {
        transform: `translate(${x}px, ${t * 106 - 3}dvh) rotate(${spin * t}deg) rotateX(${t * tumble}deg) scale(${size})`,
        opacity: Math.min(1, (1 - t) * 6),
      };
    });
    const duration = 1800 + Math.random() * 1100;
    // Start some pieces mid-fall and keep introducing new ones from above.
    const delay = Math.random() < .45 ? -Math.random() * duration * .9 : Math.random() * 1450;
    piece.animate(frames, { duration, delay, fill: 'backwards' }).onfinish = () => {
      piece.remove();
      if (!shower.childElementCount) shower.remove();
    };
  }
  return shower;
}

const liquid = {
  stretch: 6, decay: 1200, wobble: 3.5, ripple: 6,
  speed: .75, flight: 2400, bounce: 6,
};

export function createTargetColoringPreview() {
  const preview = document.createElement('span');
  preview.className = 'paint-card-preview';
  preview.setAttribute('aria-hidden', 'true');
  // The two throws miss opposite edges of the target. Keep this still for
  // the project list and its transition snapshots.
  preview.innerHTML = `
    <svg viewBox="0 0 400 400">
      <linearGradient id="paint-preview-ink">
        <stop offset=".32" stop-color="var(--letter-green)" />
        <stop offset=".68" stop-color="var(--letter-blue)" />
      </linearGradient>
      <path fill="url(#paint-preview-ink)" opacity=".62" transform="rotate(-12 200 200)"
        d="M 167 132 A 93 93 0 1 0 167 278
           C 207 246 219 246 254 267 A 78 78 0 1 0 254 133
           C 221 153 202 160 167 132 Z" />
      <path stroke="var(--letter-red)" stroke-width="2" vector-effect="non-scaling-stroke"
        fill="none" transform="rotate(-36 200 200)"
        d="M 175 119 A 101 101 0 1 0 175 281
           C 213 253 223 248 259 266 A 74 74 0 1 0 259 134
           C 223 152 213 147 175 119 Z" />
    </svg>`;
  return preview;
}

export function createMetaballPainting() {
  const mobile = matchMedia('(max-width: 800px), (pointer: coarse)');
  const game = new PaintingGame(Math.random, mobile.matches);
  const element = document.createElement('section');
  element.className = 'play-project metaball-painting';
  element.setAttribute('aria-label', 'targetcoloring');
  element.innerHTML = `
    ${playHeader('targetcoloring', 'hold to size a ball<br>release to fill the outline')}
    <div class="paint-scene">
      <div class="paint-target">
        <svg viewBox="0 0 ${BOARD_SIZE} ${BOARD_SIZE}" aria-hidden="true">
          <defs>${crayonFilter('paint-crayon')}</defs>
          <path filter="url(#paint-crayon)" />
        </svg>
        <canvas class="paint-board" tabindex="0" role="img"></canvas>
        <div class="paint-result" hidden></div>
      </div>
    </div>
    <aside class="play-panel" aria-label="painting controls">
      <details class="play-model">
        ${playAbout()}
        <div class="play-model-copy">
          <p>In firsts, start with an empty outline. In seconds, build on the smaller balls to fill the outline.</p>
          <p>You get one ball per circle. Hold to grow, then release to launch. Gaps and overspill cost points.</p>
        </div>
      </details>
      <div class="play-readouts">
        <span>round <span data-round></span> · grade <span data-grade></span></span>
        <span data-best></span>
      </div>
      <div class="paint-settings">
        ${playChoice('game mode', 'mode', ['firsts', 'seconds'], ['firsts', 'seconds'])}
        <div class="paint-difficulty">
          <span>difficulty · circles</span>
          ${playChoice('difficulty in circles', 'difficulty', ['easy', 'medium', 'hard'], ['1', '2–3', '4–6'])}
        </div>
        <span data-balls aria-live="polite" aria-atomic="true"></span>
      </div>
      <div class="play-actions">
        ${action('retry', 'try again', 'M3 11a9 9 0 1 1 2 7M3 4v7h7')}
        ${action('undo', 'undo ball', 'M20 12H4m7-7-7 7 7 7')}
        ${action('next', 'next round', 'M4 12h16m-7-7 7 7-7 7')}
      </div>
    </aside>
    <span class="play-status" role="status" aria-live="polite"></span>`;
  const $ = (selector) => element.querySelector(selector);
  const canvas = $('.paint-board');
  const ctx = canvas.getContext('2d');
  const about = $('.play-model');
  const aboutCopy = $('.play-model-copy');
  const layer = createPaintingLayer(canvas, BOARD_SIZE, liquid, about, mobile);
  about.addEventListener('toggle', () => {
    if (!mobile.matches && active && about.open && canvas.getBoundingClientRect().top < 44) {
      canvas.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'instant' : 'smooth' });
    }
    layer.invalidate();
  });
  const noiseControl = document.querySelector('.ball-controls > [data-ball-option="particles"]');
  const noiseStack = document.createElement('div');
  noiseStack.className = 'paint-noise';
  const settings = $('.paint-settings');
  const readouts = $('.play-readouts');
  const subtitle = $('.play-subtitle');
  addSettingsLink($('.play-panel'));
  function placeControls() {
    // Desktop draws the same instructions behind the balls on the canvas.
    aboutCopy.classList.toggle('paint-help', !mobile.matches);
    if (mobile.matches) {
      $('.play-panel').append(about);
      readouts.append($('[data-balls]'), $('[data-best]'));
      noiseStack.remove();
      $('.paint-target').prepend(subtitle);
    } else {
      $('.play-panel').prepend(about);
      settings.append($('[data-balls]'));
      element.append(noiseStack);
      $('.play-header').append(subtitle);
    }
  }
  placeControls();
  mobile.addEventListener('change', () => {
    placeControls();
    if (active) placeNoiseControl();
    game.setMobile(mobile.matches);
    if (!game.active && !game.balls.length && !exit) {
      game.reset(true);
      if (active) readout();
    }
  });
  const noiseHome = document.createComment('homepage noise control');
  noiseControl.before(noiseHome);
  function placeNoiseControl() {
    if (mobile.matches) noiseHome.after(noiseControl);
    else noiseStack.prepend(noiseControl);
  }
  const grade = $('[data-grade]');
  const resultArea = $('.paint-result');
  const panelNext = $('[data-action="next"]');
  const nextButton = panelNext.cloneNode(true);
  nextButton.removeAttribute('title');
  const resultContent = document.createElement('span');
  resultContent.className = 'paint-result-content';
  resultContent.append(nextButton.querySelector('svg'));
  nextButton.append(resultContent);

  const arrowClip = document.createElement('span');
  arrowClip.className = 'paint-arrow-clip';
  const panelArrow = panelNext.querySelector('svg');
  const incomingArrow = panelArrow.cloneNode(true);
  arrowClip.append(panelArrow, incomingArrow);
  panelNext.append(arrowClip);
  const finalScore = document.createElement('span');
  finalScore.className = 'paint-final-score';
  resultContent.prepend(finalScore);
  resultArea.append(nextButton);
  const finalGrade = document.createElement('small');
  const status = $('.play-status');
  let landing = false, exit, confetti;
  let active = false, frame, pointerId, keyboardHold = false, keyboardAim = false;
  let aim = { x: 320, y: 320 }, dirty = true;
  let bests = {};
  try {
    const saved = JSON.parse(localStorage.getItem('portfolio-painting-bests-v1'));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      bests = Object.fromEntries(Object.entries(saved).filter(([, score]) => Number.isFinite(score) && score >= 0 && score <= 100));
    }
  } catch { /* Scores are optional. */ }
  function bestKey() {
    // Keep earlier precision records for firsts.
    const mode = game.mode === 'firsts' ? 'precision' : game.mode;
    return game.limit === 1 ? mode : `${mode}:${game.limit}`;
  }
  function saveBest() {
    if (!game.result) return;
    const key = bestKey();
    if (game.result.percent > (bests[key] || 0)) {
      bests[key] = game.result.percent;
      try { localStorage.setItem('portfolio-painting-bests-v1', JSON.stringify(bests)); } catch { /* Private browsing. */ }
    }
  }
  function announce(text) { status.textContent = text; }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const targetArea = $('.paint-target');
  const outline = $('.paint-target svg path');
  let pointerPoint;
  function updateHover(point) {
    pointerPoint = point;
    outline.ownerSVGElement.classList.toggle('is-inside', !!point && targetContains(point.x, point.y, game.target));
  }
  targetArea.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') updateHover(boardPoint(event));
  });
  targetArea.addEventListener('pointerleave', () => updateHover(null));
  let outlineTarget, outlineColor, entrance;
  let outlineScale = 1;

  function sizeOutline(path, balls, scale) {
    if (balls.length === 1) {
      const { x, y } = balls[0];
      path.setAttribute('transform', `translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`);
    } else {
      // Scale each lobe in place so the connecting necks separate with the paint.
      path.setAttribute('d', fieldOutline(balls, scale, mobile.matches && scale < 1));
    }
  }

  function growOutline(time) {
    if (!entrance) return;
    const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (time - entrance) / 260));
    outlineScale = 1 - (1 - t) ** 3;
    sizeOutline(outline, outlineTarget.balls, outlineScale);
    if (t === 1) entrance = undefined;
  }

  function updateTarget() {
    if (outlineTarget === game.target) return;
    outlineTarget = game.target;
    outlineColor = nextPlayColor(outlineColor);
    outline.style.stroke = `var(--letter-${outlineColor})`;
    outline.removeAttribute('transform');
    entrance = reduced.matches ? undefined : performance.now();
    if (!entrance || game.target.balls.length === 1) outline.setAttribute('d', fieldOutline(game.target.balls));
    outlineScale = entrance ? 0 : 1;
    if (entrance) sizeOutline(outline, game.target.balls, 0);
    updateHover(pointerPoint);
  }

  function updateAllowance() {
    const count = $('[data-balls]');
    const left = game.limit - game.balls.length;
    const previous = count.querySelector('.paint-digit:not(.is-outgoing)');
    if (previous?.textContent === String(left)) return;
    const digit = document.createElement('span');
    digit.className = 'paint-digit';
    digit.textContent = left;
    count.replaceChildren(digit, left === 1 ? ' ball left' : ' balls left');
    if (!reduced.matches && previous && Number(previous.textContent) === left + 1) {
      const options = { duration: 260, easing: 'ease-out' };
      previous.setAttribute('aria-hidden', 'true');
      previous.classList.add('is-outgoing');
      count.prepend(previous);
      previous.animate({ translate: ['0 0', '0 -100%'] }, options).finished
        .catch(() => {}).finally(() => previous.remove());
      digit.animate({ translate: ['0 100%', '0 0'] }, options);
    }
  }
  function showResult() {
    if (!game.result) {
      if (resultArea.hidden) return;
      resultArea.hidden = true;
      confetti?.remove();
      return;
    }
    if (!resultArea.hidden) return;
    // The bounding-box center can fall outside a curved cluster.
    const { x, y, r } = game.target.balls.reduce((a, b) => a.r >= b.r ? a : b);
    const percent = value => `${value / BOARD_SIZE * 100}%`;
    Object.assign(resultArea.style, { left: percent(x), top: percent(y), width: percent(2 * r) });
    finalGrade.textContent = game.result.grade;
    finalScore.replaceChildren(finalGrade, `${game.result.percent.toFixed(1)}%`);
    resultArea.hidden = false;
    if (!reduced.matches) {
      resultArea.animate({ opacity: [0, 1] }, { duration: 260, easing: 'ease-out' });
      if (game.result.percent > 95) confetti = celebrate();
    }
    if (keyboardAim && document.activeElement === canvas) nextButton.focus({ preventScroll: true });
  }
  function readout() {
    if (exit) return;
    updateTarget();
    layer.sync(game.paint, game.result ? pulseStrength(game.result.percent) : undefined);
    if (!game.active) layer.preview(null);
    updateAllowance();
    $('[data-round]').textContent = String(game.round).padStart(2, '0');

    $('[data-action="undo"]').disabled = !game.balls.length || !!game.active;
    if (landing) return;
    grade.textContent = game.result?.grade || '—';
    showResult();
    $('[data-best]').textContent = `best · ${Number.isFinite(bests[bestKey()]) ? `${bests[bestKey()].toFixed(1)}%` : '—'}`;
    canvas.setAttribute('aria-label', `${game.mode}, ${game.limit} ${game.limit === 1 ? 'circle' : 'circles'}. Press and hold to grow, then release to place. Use arrow keys to aim and hold Space to grow.`);
  }
  function paint() {
    if (!active || !canvas.width) return;
    const ratio = canvas.width / BOARD_SIZE;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const dark = document.documentElement.dataset.theme === 'dark';
    ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    if (keyboardAim && !game.result) {
      ctx.strokeStyle = dark ? '#fff' : '#171c17'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(aim.x, aim.y, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(aim.x - 12, aim.y); ctx.lineTo(aim.x + 12, aim.y); ctx.moveTo(aim.x, aim.y - 12); ctx.lineTo(aim.x, aim.y + 12); ctx.stroke();
    }
    dirty = false;
  }
  // Keep the shape elastic without moving the point used for scoring.
  let hover, lastMove = 0, direction = 0, stretch = 0;
  function boardPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * BOARD_SIZE,
      y: (event.clientY - rect.top) / rect.height * BOARD_SIZE,
    };
  }
  function followMouse(event) {
    if (!active || event.pointerType !== 'mouse' || !event.isPrimary) return;
    const point = boardPoint(event);
    const now = performance.now();
    if (hover && !game.active) {
      const dx = point.x - hover.x, dy = point.y - hover.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 0) {
        direction = Math.atan2(dy, dx);
        stretch = liquid.stretch / 100 * Math.min(1, .63 * distance / Math.max(6, now - lastMove));
        lastMove = now;
      }
    }
    hover = point;
    if (keyboardAim && !keyboardHold) { keyboardAim = false; dirty = true; }
    schedule();
  }
  function clearMouse() {
    hover = undefined;
    stretch = 0;
    canvas.classList.remove('has-paint-cursor');
    if (!game.active) layer.preview(null);
  }
  canvas.addEventListener('pointerenter', followMouse);
  canvas.addEventListener('pointermove', followMouse);
  canvas.addEventListener('pointerleave', clearMouse);
  function updatePreview(time) {
    const cursor = hover && game.canPaint && !keyboardAim && !exit;
    canvas.classList.toggle('has-paint-cursor', !!cursor);
    const mark = game.active || (cursor && { ...layer.aim(hover.x, hover.y), r: game.sizing.minimum });
    if (!mark) { layer.preview(null); return false; }
    const age = Math.max(0, time - lastMove);
    const wave = time * liquid.speed;
    const kick = stretch * Math.exp(-age / liquid.decay) * Math.cos(age * liquid.speed / 72);
    const growth = game.sizing.minimum / mark.r;
    const wobble = kick + liquid.wobble / 100 * growth * Math.sin(wave / 177);
    const ripple = Math.min(.5, liquid.ripple / 100 * (growth + 8 * Math.abs(kick)));
    layer.preview(mark, {
      angle: direction + .3 * Math.sin(wave / 275),
      stretch: reduced.matches ? 1 : 1 + wobble,
      bend: reduced.matches ? 0 : ripple * Math.sin(wave / 133),
      opacity: .3 + .24 * growth,
    });
    return !reduced.matches;
  }
  function tick(time) {
    frame = undefined;
    if (!active || document.hidden) return;
    if (exit) {
      if (reduced.matches) { finishNext(); return; }
      const scale = exit.scaleAt(time);
      if (scale <= 0) { finishNext(); return; }
      sizeOutline(outline, outlineTarget.balls, outlineScale * scale);
      schedule();
      return;
    }
    growOutline(time);
    if (landing && layer.settled) {
      landing = false;
      saveBest();
      readout();
      if (game.result) announce(`${game.result.percent.toFixed(1)} percent. Grade ${game.result.grade}.`);
      else announce(`${game.balls.length} balls placed. Match so far: ${game.previewScore.percent.toFixed(1)} percent.`);
    }
    if (game.active) game.grow(time);
    const moving = updatePreview(time);
    if (dirty) paint();
    if (moving || game.active || landing || entrance) schedule();
  }
  function schedule() { if (active && frame === undefined && !document.hidden) frame = requestAnimationFrame(tick); }
  function resize() {
    if (!active) return;
    const width = canvas.getBoundingClientRect().width;
    if (!width) return;
    const size = Math.round(width * Math.min(window.devicePixelRatio || 1, 2));
    if (canvas.width !== size || canvas.height !== size) { canvas.width = size; canvas.height = size; dirty = true; }
    layer.invalidate(); schedule();
  }
  function releaseCapture() {
    const id = pointerId; pointerId = undefined;
    window.removeEventListener('pointerup', releasePointer, true);
    window.removeEventListener('pointercancel', cancelPointer, true);
    window.removeEventListener('mouseup', releasePointer, true);
    if (id !== undefined && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  }
  function releasePointer(event) {
    if (event.type === 'mouseup' ? event.button !== 0 : event.pointerId !== pointerId) return;
    event.preventDefault();
    event.stopPropagation();
    afterRelease(performance.now());
  }
  function cancelPointer(event) {
    if (event.pointerId === pointerId) cancelHold();
  }
  function cancelHold() {
    game.cancel(); keyboardHold = false; releaseCapture();
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined; dirty = true; readout(); schedule();
  }
  function afterRelease(time) {
    if (!game.release(time)) return;
    landing = true;
    keyboardHold = false; releaseCapture(); readout(); dirty = true; schedule();
  }
  function begin(x, y) {
    if (exit) return false;
    const point = layer.aim(x, y);
    return game.begin(point.x, point.y, performance.now());
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (!active || exit || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault(); event.stopPropagation();
    canvas.focus({ preventScroll: true });
    keyboardAim = false;
    const { x, y } = boardPoint(event);
    if (!begin(x, y)) {
      if (game.result) announce('This round is scored. Choose try again or next.');
      return;
    }
    pointerId = event.pointerId;
    // Capture can be lost mid-hold. Only a release or cancellation ends the gesture.
    window.addEventListener('pointerup', releasePointer, true);
    window.addEventListener('pointercancel', cancelPointer, true);
    if (event.pointerType === 'mouse') window.addEventListener('mouseup', releasePointer, true);
    try { canvas.setPointerCapture(event.pointerId); } catch { /* Window listeners still own the hold. */ }
    readout(); dirty = true; schedule();
  });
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
      keyboardAim = true; keyboardHold = begin(aim.x, aim.y); readout(); dirty = true; schedule();
    }
  });
  canvas.addEventListener('keyup', (event) => {
    if (keyboardHold && (event.key === ' ' || event.key === 'Enter')) { event.preventDefault(); afterRelease(performance.now()); }
  });
  canvas.addEventListener('focus', () => {
    if (canvas.matches(':focus-visible')) { keyboardAim = true; dirty = true; schedule(); }
  });
  canvas.addEventListener('blur', () => {
    keyboardAim = false;
    if (keyboardHold) cancelHold();
    else { dirty = true; schedule(); }
  });
  window.addEventListener('blur', () => { clearMouse(); if (game.active) cancelHold(); });
  document.addEventListener('visibilitychange', () => { if (active && document.hidden) cancelHold(); else schedule(); });
  function fresh(settings, next = false) {
    landing = false;
    game.cancel();
    keyboardHold = false;
    releaseCapture();
    if (settings) game.configure(settings);
    else if (next) game.next();
    else game.reset();
    aim = { x: 320, y: 320 }; readout(); dirty = true; schedule();
  }
  for (const key of ['mode', 'difficulty']) {
    const group = $(`[data-${key}]`).closest('.play-choice');
    const buttons = [...group.querySelectorAll('button')];
    selectChoice(group, buttons.findIndex(button => button.dataset[key] === game[key]));
    buttons.forEach((button, i) => button.addEventListener('click', () => {
      if (game[key] === button.dataset[key]) return;
      selectChoice(group, i);
      fresh({ [key]: button.dataset[key] });
    }));
  }
  function animateArrow(button) {
    if (reduced.matches) return;
    const svg = button.querySelector('svg');
    const arrow = svg.firstElementChild;
    // Finish a previous click before starting a new one in the same direction.
    svg.getAnimations({ subtree: true }).forEach(animation => animation.finish());
    if (button.dataset.action === 'undo') {
      svg.animate([
        { translate: '0', easing: 'ease-out' },
        { translate: '-5px', offset: .35, easing: 'ease-in-out' },
        { translate: '0' },
      ], { duration: 220 });
      return;
    }
    const incoming = arrow.cloneNode();
    svg.append(incoming);
    const options = { duration: 220, easing: 'ease-in-out' };
    // Keep the retry icon upright after its half turn.
    incoming.setAttribute('transform', 'rotate(180 12 12)');
    const motion = svg.animate({ rotate: ['0deg', '-180deg'] }, options);
    arrow.animate({ opacity: [1, 1, 0, 0] }, options);
    incoming.animate({ opacity: [0, 0, 1, 1] }, options);
    motion.finished.catch(() => {}).finally(() => incoming.remove());
  }

  $('[data-action="retry"]').addEventListener('click', event => {
    animateArrow(event.currentTarget);
    fresh();
  });
  function finishNext() {
    const { animations, focusBoard } = exit;
    exit = undefined;
    for (const animation of animations) animation.cancel();
    $('.play-panel').inert = resultArea.inert = false;
    fresh(null, true);
    if (active && focusBoard) canvas.focus({ preventScroll: true });
  }

  function advanceRound(event) {
    if (exit) return;
    const animations = [];
    exit = { animations, focusBoard: event.detail === 0 };
    if (reduced.matches) { finishNext(); return; }

    cancelHold();
    clearMouse();
    $('.play-panel').inert = resultArea.inert = true;
    resultArea.getAnimations().forEach(animation => animation.finish());
    ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    confetti?.remove();
    exit.scaleAt = layer.shrink();
    const leave = { duration: 260, easing: 'ease-in', fill: 'forwards' };
    if (event.currentTarget === panelNext) {
      const slide = { ...leave, easing: 'ease-in-out' };
      animations.push(panelArrow.animate({ translate: ['0', '140%'] }, slide));
      animations.push(incomingArrow.animate({ translate: ['-140%', '0'] }, slide));
    }
    if (!resultArea.hidden) {
      const travel = 'calc(100% + 20px)';
      animations.push(resultContent.animate({ translate: ['0', travel], scale: [1, 0] }, leave));
    }
    schedule();
  }
  panelNext.addEventListener('click', advanceRound);
  nextButton.addEventListener('click', advanceRound);
  $('[data-action="undo"]').addEventListener('click', event => {
    cancelHold();
    const lastBall = game.balls.at(-1);
    if (!game.undo()) return;
    layer.undo(lastBall);
    landing = game.balls.length > 0;
    animateArrow(event.currentTarget);
    readout(); dirty = true; schedule();
    announce('Last ball removed.');
  });
  document.addEventListener('portfolio-theme-change', () => { dirty = true; schedule(); });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);
  return {
    element, game,
    start() {
      active = true;
      layer.start();
      placeNoiseControl();
      readout(); resize(); dirty = true; schedule();
    },
    stop() {
      if (!active) return;
      active = false;
      updateHover(null);
      clearMouse();
      if (exit) finishNext();
      cancelHold();
      confetti?.remove();
      layer.stop();
      noiseHome.after(noiseControl);
    },
  };
}
