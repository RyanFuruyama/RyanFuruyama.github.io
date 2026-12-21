import { PaintingGame, PaintingRun, PLAY_ROUNDS, ATTACK_ROUNDS, gradeFor, difficulties, fieldOutline, targetContains, pulseStrength, BOARD_SIZE } from './metaball-game.js?v=29';
import { createPaintingLayer } from './grid.js?v=203';
import { addSettingsLink, icon, playHeader, playAbout, playChoice, selectChoice, nextPlayColor, crayonFilter } from './play-ui.js?v=5';

// Lucide ruler-dimension-line and timer · public/lucide-license.txt
const rulerIcon = icon('<path d="M10 15v-3m4 3v-3m4 3v-3M2 8V4m20 2H2m20 2V4M6 15v-3"/><rect x="2" y="12" width="20" height="8" rx="2"/>');
const timerIcon = icon('<path d="M10 2h4m-2 12 3-3"/><circle cx="12" cy="14" r="8"/>');

const difficultyLabels = { chill: '0', normal: '1', hard: '2', extra: 'X' };
const guideDiameter = 12;

const remarks = {
  F: 'you color to the beat of your own drum',
  D: 'we can work with this',
  'C−': 'at least you got more in than out',
  C: 'the hand grows steady. keep practicing!',
  'C+': 'those edges are coming together',
  'B−': 'you’re getting the hang of the hold',
  B: 'good eye tiger',
  'B+': 'an A student in the making',
  'A−': 'welcome to the A team',
  A: 'well color me impressed',
  'A+': 'this one’s going on the fridge',
};

function formatTime(ms) {
  const tenths = Math.round(ms / 100);
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, '0')}.${tenths % 10}`;
}

const descriptions = {
  chill: 'bullseyes and unlimited undos',
  normal: 'one undo per ball each round',
  hard: 'no undo',
  extra: 'no coloring outside the lines',
};

const circleChoices = [
  ['single', '1 circle', '<circle cx="12" cy="12" r="8"/>'],
  // The favicon silhouette, using the same stroke as the other play controls.
  ['few', '2–3 circles', `<path transform="translate(-1 -1) rotate(25 12 13)"
    d="M6 5.5c2.1 0 2.7 1.4 4.2 1.4 1.4 0 2.6-1.4 5.3-1.4a7.5 7.5 0 1 1-6.8 10.7c-.7-1.4-1.4-1.7-2.7-1.7a4.5 4.5 0 0 1 0-9Z"/>`],
  ['many', '4–6 circles', `<path d="M10.5 3.6
    C11.9 3.6 12.6 1.6 15.2 1.6 C18.6 1.6 20 4.6 19.2 7.7
    C18.8 9.3 19.1 9.7 20.2 10.5 C24.5 13.8 22.1 18.8 16.8 18.1
    C15.6 17.9 15.4 18.4 15.1 19.4 C14.2 23.2 9.8 23.6 8.7 19.6
    C8.3 18.4 8 18 7 18.2 C1.7 18.7 -.2 14.1 3.5 10.5
    C4.4 9.6 4.3 9 3.9 7.7 C2.9 4.2 5.4 1.7 8.5 2.9
    C9.3 3.2 9.9 3.6 10.5 3.6Z"/>`],
];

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
  // Static fieldAt contours for the project list and transition snapshots.
  // At y=200, (x, radius) pairs are (116, 94) and (286, 81) for the paint,
  // (110, 96) and (294, 76) for the target, before their separate rotations.
  preview.innerHTML = `
    <svg viewBox="0 0 400 400">
      <linearGradient id="paint-preview-ink">
        <stop offset="0" stop-color="var(--letter-green)" />
        <stop offset="1" stop-color="var(--letter-blue)" />
      </linearGradient>
      <path fill="url(#paint-preview-ink)" opacity=".34" transform="rotate(-12 200 200)"
        d="M149.8 112.3
           A94 94 0 1 0 149.8 287.7
           C161.1 283.4 172.4 277.4 183.8 274.5
           C195.1 271.6 206.4 271.1 217.7 271.8
           C229 272.6 240.4 274.6 251.7 276.6
           C263 278.7 274.3 281 285.7 281
           A81 81 0 1 0 285.7 119
           C274.3 119 263 121.3 251.7 123.4
           C240.4 125.4 229 127.4 217.7 128.2
           C206.4 128.9 195.1 128.4 183.8 125.5
           C172.4 122.6 161.1 116.6 149.8 112.3 Z" />
      <path stroke="var(--letter-red)" stroke-width="2" vector-effect="non-scaling-stroke"
        fill="none" transform="rotate(-36 200 200)"
        d="M164.3 120.8
           A96 96 0 1 0 164.3 279.2
           C169.4 275.7 174.4 271.6 179.5 268.2
           C184.6 264.9 189.7 262.3 194.8 260.7
           C205 257.4 215.2 257.9 225.4 259.9
           C245.7 263.9 266.1 273.6 286.5 275.6
           A76 76 0 1 0 286.5 124.4
           C266.1 126.4 245.7 136.1 225.4 140.1
           C215.2 142.1 205 142.6 194.8 139.3
           C189.7 137.7 184.6 135.1 179.5 131.8
           C174.4 128.4 169.4 124.3 164.3 120.8 Z" />
    </svg>`;
  return preview;
}

export function createMetaballPainting() {
  const mobile = matchMedia('(max-width: 800px), (pointer: coarse)');
  const practice = new PaintingGame(Math.random, mobile.matches);
  let game = practice, run;
  const settingKeys = ['mode', 'circles', 'difficulty'];
  const element = document.createElement('section');
  element.className = 'play-project metaball-painting';
  element.setAttribute('aria-label', 'targetcoloring');
  element.innerHTML = `
    ${playHeader('targetcoloring', 'hold to size a ball<br>release to fill the outline')}
    <div class="paint-scene">
      <div class="paint-target">
        <svg viewBox="0 0 ${BOARD_SIZE} ${BOARD_SIZE}" aria-hidden="true">
          <defs>${crayonFilter('paint-crayon')}</defs>
          <g class="paint-shape">
            <path filter="url(#paint-crayon)" />
            <path class="paint-guides" stroke="none" filter="url(#paint-crayon)" />
          </g>
        </svg>
        <div class="paint-board" tabindex="-1" role="img"></div>
        <div class="paint-message" hidden><span class="play-subtitle"></span></div>
        <div class="paint-result" hidden></div>
      </div>
      <section hidden class="paint-card" tabindex="-1" aria-labelledby="paint-card-title">
        <div id="paint-card-title" tabindex="-1" aria-live="polite"></div>
        <div class="paint-card-instructions" hidden></div>
        <div class="paint-report" hidden>
          <div class="paint-total">
            <span class="paint-mark">
              <span data-total></span>
              <svg viewBox="0 0 112 88" aria-hidden="true">
                <path d="M80 7C53 1 9 19 5 49S46 90 80 75 119 20 86 10Q74 5 59 9"/>
              </svg>
            </span>
            <span data-average></span>
          </div>
          <div data-remark hidden></div>
          <ol></ol>
          <div class="paint-time" data-summary><span></span><span></span></div>
          <div class="paint-time" data-undos hidden>undos <span></span></div>
          <div class="paint-time" data-points hidden>score <span></span></div>
        </div>
        <div class="paint-card-actions">
          <button type="button" data-practice></button>
          <button type="button" data-ready aria-keyshortcuts="ArrowRight">ready!</button>
        </div>
      </section>
    </div>
    <aside class="play-panel" aria-label="painting controls">
      <div class="play-readouts">
        <output data-grade aria-label="total grade" hidden></output>
        <span class="paint-best" title="best score">
          ${icon('<path d="M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2v2a5 5 0 0 0 5 5m11-7h4v2a5 5 0 0 1-5 5m-5 2v4m-4 3h8m-7 0 1-3h4l1 3"/>')}
          <output data-best aria-label="best score"></output>
        </span>
      </div>
      <div class="paint-settings">
        <div class="paint-difficulty paint-level">
          <span>level</span>
          ${playChoice('level', 'difficulty', difficulties, difficulties.map(key => difficultyLabels[key]))}
        </div>
        <div class="paint-difficulty paint-circles">
          <span>circles</span>
          ${playChoice('circles', 'circles', circleChoices.map(([key]) => key), circleChoices.map(([, , shape]) => icon(shape)))}
        </div>
        ${playChoice('game mode', 'mode', ['firsts', 'seconds'], ['firsts', 'seconds'])}
        <span data-balls aria-live="polite" aria-atomic="true"><span class="paint-count"></span> <span class="paint-unit"></span></span>
      </div>
      <div class="play-actions">
        ${action('retry', 'try again', 'M3 11a9 9 0 1 1 2 7M3 4v7h7')}
        ${action('undo', 'undo ball', 'M20 12H4m7-7-7 7 7 7')}
        ${action('next', 'next round', 'M4 12h16m-7-7 7 7-7 7')}
      </div>
      ${playChoice('session', 'session', ['practice', 'play', 'attack'], ['practice', rulerIcon, timerIcon])}
      <details class="play-model">
        ${playAbout()}
        <div class="play-model-copy">
          <p>Test how accurately you can color inside the lines.</p>
          <p>Start empty in firsts or build on smaller balls in seconds.</p>
          <p>In highscore, complete five rounds for one total grade.</p>
          <p>In time attack, earn an A or better to progress. Complete ${ATTACK_ROUNDS} shapes. Unlimited undo.</p>
        </div>
      </details>
    </aside>
    <span class="play-status" role="status" aria-live="polite"></span>`;
  const $ = (selector) => element.querySelector(selector);
  for (const [key, label] of circleChoices) {
    const button = $(`[data-circles="${key}"]`);
    button.setAttribute('aria-label', label);
    button.title = label;
  }
  const board = $('.paint-board');
  const about = $('.play-model');
  const aboutCopy = $('.play-model-copy');
  const layer = createPaintingLayer(board, BOARD_SIZE, {
    ...liquid,
    get flight() { return liquid.flight / (game.timeAttack ? 1.2 : 1); },
  }, about, mobile);
  about.addEventListener('toggle', () => {
    if (!mobile.matches && active && about.open && board.getBoundingClientRect().top < 44) {
      board.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'instant' : 'smooth' });
    }
    layer.invalidate();
  });
  const noiseControl = document.querySelector('.ball-controls > [data-ball-option="particles"]');
  const noiseStack = document.createElement('div');
  noiseStack.className = 'paint-noise';
  const readouts = $('.play-readouts');
  const grade = $('[data-grade]');
  const circlesControl = $('.paint-circles');
  const modeControl = $('.paint-settings > .play-choice');
  const practiceButton = $('[data-session="practice"]');
  const playButton = $('[data-session="play"]');
  const attackButton = $('[data-session="attack"]');
  const modes = [
    { button: playButton, name: 'highscore', instructions: `${PLAY_ROUNDS} rounds. a final grade.\nsettings locked` },
    { button: attackButton, name: 'time atk', instructions: `${ATTACK_ROUNDS} rounds. unlimited undos.\nonly As in this family` },
  ];
  let selectedMode;
  const sessionControl = playButton.closest('.play-choice');
  selectChoice(sessionControl, 0);
  const progress = document.createElement('div');
  progress.className = 'paint-progress';
  progress.hidden = true;
  progress.innerHTML = `<span>round <span data-current></span> <span class="paint-round-total">of ${PLAY_ROUNDS}</span></span> <span role="timer"></span>`;
  const clock = progress.querySelector('[role="timer"]');
  const subtitle = $('.play-header .play-subtitle');
  addSettingsLink($('.play-panel'));
  function placeControls() {
    // Desktop draws the same instructions behind the balls on the shared canvas.
    aboutCopy.classList.toggle('paint-help', !mobile.matches);
    if (mobile.matches) {
      about.before(sessionControl);
      circlesControl.before(modeControl);
      readouts.prepend(progress, grade);
      readouts.append($('[data-balls]'));
      noiseStack.remove();
      $('.paint-target').prepend(subtitle);
    } else {
      readouts.before(progress);
      readouts.after(sessionControl);
      progress.firstElementChild.after(grade);
      readouts.prepend($('[data-balls]'));
      circlesControl.after(modeControl);
      element.append(noiseStack);
      subtitle.hidden = false;
      $('.play-header').append(subtitle);
    }
  }
  function placeClock() {
    const inHeader = run?.timeAttack && !run.complete && !mobile.matches;
    const parent = inHeader ? $('.play-header') : progress;
    if (clock.parentNode !== parent) parent.append(clock);
  }
  placeControls();
  mobile.addEventListener('change', () => {
    placeControls();
    placeClock();
    updateSessionButtons();
    if (active) placeNoiseControl();
    game.setMobile(mobile.matches);
    if (!run && !game.active && !game.pending && !game.balls.length && !game.misses && !exit) {
      game.reset(true);
      clearMessage();
      if (active) readout();
    }
  });
  const noiseHome = document.createComment('homepage noise control');
  noiseControl.before(noiseHome);
  function placeNoiseControl() {
    if (mobile.matches) noiseHome.after(noiseControl);
    else noiseStack.prepend(noiseControl);
  }
  const resultArea = $('.paint-result');
  const undoButton = $('[data-action="undo"]');
  undoButton.setAttribute('aria-keyshortcuts', 'ArrowLeft');
  undoButton.title = 'undo ball (←)';
  const panelNext = $('[data-action="next"]');
  const nextButton = panelNext.cloneNode(true);
  panelNext.setAttribute('aria-keyshortcuts', 'ArrowRight');
  nextButton.removeAttribute('title');
  const resultContent = document.createElement('span');
  resultContent.className = 'paint-result-content';
  const resultArrow = nextButton.querySelector('svg');
  const retryHint = document.createElement('span');
  retryHint.className = 'paint-retry-hint';
  retryHint.textContent = 'try again';
  resultContent.append(resultArrow, retryHint);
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
  const scoreValue = document.createTextNode('');
  finalScore.append(finalGrade, scoreValue);
  const status = $('.play-status');
  let landing = false, exit, confetti;
  const captured = new Set();
  let active = false, frame, mouseId;
  const practiceStore = 'portfolio-painting-bests-v1';
  const playStore = 'portfolio-painting-runs-v1';
  const attackStore = 'portfolio-painting-attack-v1';
  const maxTotal = PLAY_ROUNDS * 100;
  function loadBests(store, max) {
    try {
      const saved = JSON.parse(localStorage.getItem(store));
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        return Object.fromEntries(Object.entries(saved).filter(([, score]) => Number.isFinite(score) && score >= 0 && score <= max));
      }
    } catch { /* Scores are optional. */ }
    return {};
  }
  const practiceBests = loadBests(practiceStore, 100);
  const playBests = loadBests(playStore, maxTotal);
  const attackBests = loadBests(attackStore, Number.MAX_SAFE_INTEGER);
  function practiceKey() {
    // Keep existing practice records keyed by the actual number of circles.
    const mode = game.mode === 'firsts' ? 'precision' : game.mode;
    return `${mode}:${game.limit}:${game.difficulty}`;
  }
  function playKey({ difficulty, circles, mode }, rounds = PLAY_ROUNDS) {
    return `${rounds}:${difficulty}:${circles}:${mode}`;
  }
  function saveBest() {
    if (!game.result || game.mixedDifficulty || (run && !run.complete)) return;
    if (run?.timeAttack) {
      const key = playKey(game, run.limit);
      attackBests[key] = Math.min(attackBests[key] ?? Infinity, run.elapsed);
      attackBests[key + ':points'] = Math.max(attackBests[key + ':points'] ?? 0, run.points);
      try { localStorage.setItem(attackStore, JSON.stringify(attackBests)); } catch { /* Private browsing. */ }
      return;
    }
    const bests = run ? playBests : practiceBests;
    const key = run ? playKey(game) : practiceKey();
    const score = run ? run.total : game.result.percent;
    if (score <= (bests[key] ?? -1)) return;
    bests[key] = score;
    try { localStorage.setItem(run ? playStore : practiceStore, JSON.stringify(bests)); } catch { /* Private browsing. */ }
  }
  function selectedSettings() {
    return Object.fromEntries(settingKeys.map(key => [
      key, $(`[data-${key}][aria-pressed="true"]`).dataset[key],
    ]));
  }
  function updateBest() {
    const playing = !!run || !card.hidden;
    const settings = card.hidden ? game : selectedSettings();
    const attack = selectedMode === attackButton;
    const score = attack ? attackBests[playKey(settings, ATTACK_ROUNDS)]
      : playing ? playBests[playKey(settings)] : practiceBests[practiceKey()];
    const label = attack ? 'fastest time' : playing ? 'best five-round grade' : 'best score';
    $('.paint-best').title = label;
    const output = $('[data-best]');
    output.setAttribute('aria-label', label);
    if (score === undefined) output.textContent = '—';
    else if (attack) output.textContent = formatTime(score);
    else if (playing) {
      const average = score / PLAY_ROUNDS;
      output.textContent = `${gradeFor(average)} (${average.toFixed(1)}%)`;
    } else output.textContent = score.toFixed(1) + '%';
  }
  function announce(text) { status.textContent = text; }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const targetArea = $('.paint-target');
  const shape = $('.paint-shape');
  const outline = shape.querySelector('path');
  const guides = $('.paint-guides');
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
  const shapeDuration = 200;
  let shapeCenter, shapeScale = 1;

  function updateGuides(balls) {
    if (game.difficulty === 'chill') {
      const dots = balls.map(({ x, y }) => ({ x, y, r: guideDiameter / 2 }));
      guides.setAttribute('d', fieldOutline(dots));
    } else guides.removeAttribute('d');
  }

  // The SVG and canvas sample the same clock, even if next interrupts entry.
  function shapeMotion(leaving) {
    const start = performance.now();
    const from = shapeScale;
    // Suppress hover fades while a target changes under the pointer.
    outline.ownerSVGElement.style.transition = 'none';
    return {
      center: shapeCenter, start, duration: shapeDuration,
      scaleAt(time) {
        const t = Math.min(1, Math.max(0, (time - start) / shapeDuration));
        return leaving ? from * (1 - t * t) : 1 - (1 - t) ** 2;
      },
    };
  }

  function sizeShape(scale) {
    shapeScale = scale;
    const { x, y } = shapeCenter;
    if (scale === 1) {
      shape.removeAttribute('transform');
      if (!exit) outline.ownerSVGElement.style.removeProperty('transition');
    } else {
      shape.setAttribute('transform', `translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`);
    }
  }

  function updateTarget() {
    if (outlineTarget === game.target) return;
    outlineTarget = game.target;
    const { balls } = outlineTarget;
    // Clusters are centered by precisionTarget. Single targets can be off-center.
    shapeCenter = balls.length === 1 ? balls[0] : { x: BOARD_SIZE / 2, y: BOARD_SIZE / 2 };
    outlineColor = nextPlayColor(outlineColor);
    outline.style.stroke = guides.style.fill = `var(--letter-${outlineColor})`;
    outline.setAttribute('d', fieldOutline(balls));
    updateGuides(balls);
    entrance = reduced.matches ? undefined : shapeMotion(false);
    sizeShape(entrance ? 0 : 1);
    updateHover(pointerPoint);
  }

  function updateAllowance() {
    const count = $('.paint-count');
    const left = game.remaining;
    const previous = count.querySelector('.paint-digit:not(.is-outgoing)');
    if (previous?.textContent === String(left)) return;
    const digit = document.createElement('span');
    digit.className = 'paint-digit';
    digit.textContent = left;
    count.replaceChildren(digit);
    $('.paint-unit').textContent = left === 1 ? 'shot' : 'shots';
    if (!reduced.matches && previous) {
      const direction = left > Number(previous.textContent) ? 1 : -1;
      const options = { duration: 260, easing: 'ease-out' };
      previous.setAttribute('aria-hidden', 'true');
      previous.classList.add('is-outgoing');
      count.prepend(previous);
      previous.animate({ translate: ['0 0', `0 ${direction * 100}%`] }, options).finished
        .catch(() => {}).finally(() => previous.remove());
      digit.animate({ translate: [`0 ${-direction * 100}%`, '0 0'] }, options);
    }
  }
  const percent = value => `${value / BOARD_SIZE * 100}%`;
  // The bounding-box center can fall outside a curved cluster.
  const largestLobe = () => game.target.balls.reduce((a, b) => a.r >= b.r ? a : b);
  function positionScore() {
    const { x, y, r } = largestLobe();
    Object.assign(resultArea.style, { left: percent(x), top: percent(y), width: percent(2 * r) });
  }
  function shouldCelebrate() {
    return !reduced.matches && game.result.percent > 95;
  }
  function showResult() {
    if (!game.result || (run?.complete && !card.hidden)) {
      if (resultArea.hidden) return;
      resultArea.hidden = true;
      confetti?.remove();
      return;
    }
    if (!resultArea.hidden) return;
    const failed = run?.timeAttack && !run.paused;
    resultArrow.style.display = failed ? 'none' : '';
    retryHint.hidden = !failed;
    nextButton.setAttribute('aria-label', failed ? 'try this shape again' : panelNext.title);
    positionScore();
    finalGrade.textContent = game.result.grade;
    scoreValue.data = `${game.result.percent.toFixed(1)}%`;
    resultArea.hidden = false;
    if (!reduced.matches) {
      resultArea.animate({ opacity: [0, 1] }, { duration: 260, easing: 'ease-out' });
      if (shouldCelebrate()) confetti = celebrate();
    }
  }
  const message = $('.paint-message');
  let inspection;
  let messageTimer;
  let showingMiss = false;
  function centerOnTarget(node) {
    const { x, y } = largestLobe();
    Object.assign(node.style, { left: percent(x), top: percent(y), translate: '-50% -50%', maxWidth: '90%' });
  }
  function updateGrace() {
    // Temporary hints and misses own this same line until they fade out.
    if (messageTimer !== undefined || !active || exit) return;
    const showGrace = inspection ? !inspection.shrinking : game.difficulty === 'extra' && !game.result;
    if (!game.hasSpill || !showGrace) {
      if (!message.hidden) clearMessage();
      return;
    }
    const value = inspection?.value ?? game.grace;
    const text = `grace ${value < 0 ? Math.min(-.01, value).toFixed(2) : value.toFixed(2)}%`;
    if (message.firstElementChild.textContent !== text) message.firstElementChild.textContent = text;
    if (message.hidden) {
      if (mobile.matches) subtitle.hidden = true;
      message.hidden = false;
      centerOnTarget(message);
      if (!reduced.matches) message.animate({ opacity: [0, 1] }, { duration: 150 });
    }
  }
  function readout(missedShot) {
    if (exit) return;
    updateTarget();
    // A missed ball is visible during its flight but never contributes to the score.
    const paint = game.paint;
    if (inspection?.rejected && !inspection.shrinking) paint.push(inspection.ball);
    for (const flight of game.flights) paint.push(flight.ball);
    if (missedShot && !reduced.matches) paint.push(missedShot);
    layer.sync(paint, game.result && !inspection ? pulseStrength(game.result.percent) : undefined, entrance);
    if (missedShot) layer.undo(missedShot, true);
    if (!game.active) layer.preview(null);
    if (!inspection?.rejected || inspection.shrinking) updateAllowance();
    updateGrace();
    if (run) $('[data-current]').textContent = game.round;

    updateSessionButtons();
    const passed = run?.timeAttack && run.paused;
    undoButton.disabled = passed || !!run?.complete || !!inspection || !game.canUndo;
    $('[data-action="retry"]').disabled = run?.timeAttack ? passed || !game.result : !!run || game.difficulty === 'extra';
    panelNext.disabled = !!run && (landing || !game.result || !run.paused);
    panelNext.title = run?.complete ? 'show scorecard' : 'next round';
    panelNext.setAttribute('aria-label', panelNext.title);
    // Skip only the wait. Keep the existing fade and its finished state across targets.
    if (game.result && mobile.matches && !subtitle.hidden) {
      const intro = subtitle.getAnimations().find(animation => animation.animationName === 'jar-intro');
      const delay = intro?.effect.getTiming().delay;
      if (intro && intro.currentTime < delay) intro.currentTime = delay;
    }
    if (run) grade.textContent = run.grade;
    if (!landing || !game.result) showResult();
    if (landing) return;
    updateBest();
    board.setAttribute('aria-label', `${game.mode}, level ${difficultyLabels[game.difficulty]}, ${game.limit} ${game.limit === 1 ? 'circle' : 'circles'}. Press and hold to grow, then release to place. Press the left arrow to undo or the right arrow to ${run ? 'advance after completing a shape' : 'skip to the next shape'}.`);
  }
  // Keep the shape elastic without moving the point used for scoring.
  let hover, lastMove = 0, direction = 0, stretch = 0;
  function boardPoint(event) {
    const rect = board.getBoundingClientRect();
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
    schedule();
  }
  function clearMouse() {
    hover = undefined;
    stretch = 0;
    board.classList.remove('has-paint-cursor');
    if (!game.active) layer.preview(null);
  }
  board.addEventListener('pointerenter', followMouse);
  board.addEventListener('pointermove', followMouse);
  board.addEventListener('pointerleave', clearMouse);
  function updatePreview(time) {
    const cursor = hover && canStartShot();
    board.classList.toggle('has-paint-cursor', !!cursor);
    const holds = game.holds.size ? game.holds.values()
      : cursor ? [{ x: hover.x, y: hover.y, r: game.sizing.minimum }] : null;
    if (!holds) { layer.preview(null); return false; }
    const dimCursor = !game.holds.size && document.documentElement.dataset.theme !== 'dark';
    const age = Math.max(0, time - lastMove);
    const wave = time * liquid.speed;
    const kick = stretch * Math.exp(-age / liquid.decay) * Math.cos(age * liquid.speed / 72);
    layer.preview(holds, mark => {
      const growth = game.sizing.minimum / mark.r;
      const wobble = kick + liquid.wobble / 100 * growth * Math.sin(wave / 177);
      const ripple = Math.min(.5, liquid.ripple / 100 * (growth + 8 * Math.abs(kick)));
      return {
        angle: direction + .3 * Math.sin(wave / 275),
        stretch: reduced.matches ? 1 : 1 + wobble,
        bend: reduced.matches ? 0 : ripple * Math.sin(wave / 133),
        opacity: dimCursor ? .27 : .3 + .24 * growth,
      };
    });
    return !reduced.matches;
  }
  function inspectNext() {
    inspection = game.pending ? { ball: game.pending.ball, initial: game.grace, value: game.grace } : undefined;
  }
  function checkLanding(time) {
    if (inspection.start === undefined) {
      if (!layer.landed(inspection.ball)) return;
      if (showingMiss) clearMessage();
      inspection.balance = game.settle();
      inspection.rejected = !!game.feedback;
      inspection.start = time;
    }
    if (inspection.shrinking) {
      if (!layer.hasMark(inspection.ball)) inspectNext();
      return;
    }
    const progress = reduced.matches || inspection.balance === inspection.initial
      ? 1 : Math.min(1, (time - inspection.start) / 420);
    inspection.value = inspection.balance + (inspection.initial - inspection.balance) * (1 - progress) ** 2;
    updateGrace();
    if (progress < 1) return;
    // Only a successful finish fades grace out. Misses replace it immediately.
    if (game.result && !inspection.rejected && !message.hidden && !reduced.matches) {
      if (inspection.fadeAt === undefined) {
        inspection.fadeAt = time;
        message.animate({ opacity: [1, 0] }, { delay: 140, duration: 150, fill: 'forwards' });
      }
      if (time - inspection.fadeAt < 290) return;
    }
    if (!inspection.rejected) {
      if (game.result) clearMessage();
      inspectNext();
      return;
    }
    inspection.shrinking = true;
    layer.undo(inspection.ball);
    showMessage(game.feedback, true);
    readout();
    if (reduced.matches) inspectNext();
  }
  function tick(time) {
    frame = undefined;
    if (!active || document.hidden || (run && !card.hidden)) return;
    if (exit) {
      if (reduced.matches) { finishNext(); return; }
      if (!exit.motion) {
        if (exit.scoreSlide.playState === 'running') { schedule(); return; }
        startShapeExit();
      }
      sizeShape(exit.motion.scaleAt(time));
      if (shapeScale <= 0) { finishNext(); return; }
      schedule();
      return;
    }
    if (entrance) {
      sizeShape(reduced.matches ? 1 : entrance.scaleAt(time));
      if (shapeScale === 1) entrance = undefined;
    }
    if (inspection) checkLanding(time);
    // The last miss owns the center until its fade completes. The message
    // timer resumes this step without polling for the duration of the hint.
    if (landing && !inspection && layer.settled) {
      if (game.result && showingMiss) return;
      landing = false;
      if (game.result && run) {
        if (!run.timeAttack) {
          run.record(game.round, game.result, performance.now());
          updateClock();
        }
        scheduleAdvance(shouldCelebrate() ? 1800 : 1650);
      }
      saveBest();
      readout();
      if (game.result) announce(`${game.result.percent.toFixed(1)} percent. Grade ${game.result.grade}.`);
      else if (!game.feedback) announce(`${game.balls.length} balls placed. Match so far: ${game.previewScore.percent.toFixed(1)} percent.`);
    }
    if (game.active) game.grow(time);
    const moving = updatePreview(time);
    if (moving || game.active || landing || entrance) schedule();
  }
  function schedule() { if (active && frame === undefined && !document.hidden) frame = requestAnimationFrame(tick); }
  function resize() {
    if (!active) return;
    if (!showingMiss && messageTimer !== undefined) positionMessage();
    layer.invalidate(); schedule();
  }
  function releaseCapture(id) {
    for (const pointer of captured) {
      if (id !== undefined && pointer !== id) continue;
      if (board.hasPointerCapture?.(pointer)) board.releasePointerCapture(pointer);
      captured.delete(pointer);
    }
    if (id === undefined || id === mouseId) {
      mouseId = undefined;
      window.removeEventListener('mouseup', releasePointer, true);
    }
    if (captured.size) return;
    window.removeEventListener('pointerup', releasePointer, true);
    window.removeEventListener('pointercancel', cancelPointer, true);
  }
  function releasePointer(event) {
    const id = event.type === 'mouseup' ? mouseId : event.pointerId;
    if (!captured.has(id) || (event.type === 'mouseup' && event.button !== 0)) return;
    event.preventDefault();
    event.stopPropagation();
    afterRelease(performance.now(), id);
  }
  function cancelPointer(event) {
    if (!captured.has(event.pointerId)) return;
    game.cancel(event.pointerId);
    releaseCapture(event.pointerId);
    readout(); schedule();
  }
  function cancelHold() {
    game.cancel(); releaseCapture();
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined; readout(); schedule();
  }
  function clearMessage() {
    clearTimeout(messageTimer);
    messageTimer = undefined;
    showingMiss = false;
    message.hidden = true;
    message.getAnimations().forEach(animation => animation.cancel());
  }
  function positionMessage() {
    const { x, y, r } = largestLobe();
    const bounds = board.getBoundingClientRect();
    const scale = bounds.width / BOARD_SIZE;
    if (!scale) return;
    const safeTop = mobile.matches ? 52 : 0;
    const occupied = game.result || game.paint.some(ball => Math.hypot(ball.x - x, ball.y - y) < ball.r + 16);
    // Wrap the hint inside the largest circle, leaving room for its center dot.
    message.style.maxWidth = percent(1.7 * r);
    const halfHeight = message.offsetHeight / 2;
    const guide = game.difficulty === 'chill' ? halfHeight + guideDiameter / 2 * scale + 5 : 0;
    if (!occupied && halfHeight + guide <= r * scale * .8 &&
        bounds.top + y * scale + guide - halfHeight >= safeTop) {
      Object.assign(message.style, { left: percent(x), top: percent(y), translate: `-50% calc(-50% + ${guide}px)` });
      return;
    }
    // Keep the grade and its next button clear on the side with more space.
    const top = Math.min(...game.target.balls.map(ball => ball.y - ball.r));
    const bottom = Math.max(...game.target.balls.map(ball => ball.y + ball.r));
    const above = top > BOARD_SIZE - bottom && bounds.top + top * scale > safeTop + 40;
    message.style.maxWidth = '90%';
    const margin = (message.offsetWidth / 2 + 6) / scale;
    Object.assign(message.style, {
      left: percent(Math.max(margin, Math.min(BOARD_SIZE - margin, x))),
      top: percent(above ? top : bottom),
      translate: above ? '-50% calc(-100% - 10px)' : '-50% 10px',
    });
  }
  function showMessage(text, isMiss = false) {
    clearMessage();
    showingMiss = isMiss;
    announce(text);
    if (mobile.matches) subtitle.hidden = true;
    message.firstElementChild.textContent = text;
    message.hidden = false;
    if (isMiss) centerOnTarget(message);
    else positionMessage();
    const finalMiss = isMiss && game.result;
    const hold = finalMiss ? 700 : 4000;
    const fade = reduced.matches ? 0 : finalMiss ? 180 : 400;
    if (fade) {
      if (!isMiss) message.animate({ opacity: [0, 1] }, { duration: 150 });
      message.animate({ opacity: [1, 0] }, { delay: hold, duration: fade, fill: 'forwards' });
    }
    messageTimer = setTimeout(() => {
      clearMessage();
      if (landing) schedule();
      else updateGrace();
    }, hold + fade);
  }
  function afterRelease(time, id) {
    const shot = game.release(time, id);
    if (!shot) return;
    if (game.pending && !inspection) inspectNext();
    if (run?.timeAttack) {
      // Score on release. Neither the renderer nor the next shape charges the clock.
      if (game.feedback && !game.result) showMessage(game.feedback, true);
      if (game.result) {
        clearMessage();
        run.record(game.round, game.result, time);
        updateClock();
        // Wait for a passing shot to land before changing shapes. A miss can be undone immediately.
        landing = run.paused;
        if (!landing) announce(`${game.result.grade}, ${game.result.percent.toFixed(1)} percent. Undo or try again.`);
      }
    } else landing = true;
    releaseCapture(id);
    readout(run?.timeAttack && game.feedback ? shot : undefined);
    schedule();
  }
  function canStartShot() {
    if (exit || !game.canPaint) return false;
    // The free slot becomes available when the rejection is shown, after the grace roll.
    const refundPending = inspection?.rejected && !inspection.shrinking && game.feedback === 'extra ball';
    return !refundPending || game.remaining - game.holds.size > 1;
  }
  board.addEventListener('pointerdown', (event) => {
    const touch = event.pointerType === 'touch';
    if (!active || exit || (!touch && (!event.isPrimary || event.button !== 0 || game.active))) return;
    event.preventDefault(); event.stopPropagation();
    const { x, y } = boardPoint(event);
    if (!canStartShot() || !game.begin(x, y, performance.now(), event.pointerId)) {
      if (game.result && !run?.timeAttack) announce('This round is scored. Choose next to continue.');
      return;
    }
    if (messageTimer !== undefined) clearMessage();
    board.focus({ preventScroll: true });
    captured.add(event.pointerId);
    // Capture can be lost mid-hold. Only a release or cancellation ends the gesture.
    window.addEventListener('pointerup', releasePointer, true);
    window.addEventListener('pointercancel', cancelPointer, true);
    if (event.pointerType === 'mouse') {
      mouseId = event.pointerId;
      window.addEventListener('mouseup', releasePointer, true);
    }
    try { board.setPointerCapture(event.pointerId); } catch { /* Window listeners still own the hold. */ }
    readout(); schedule();
  });
  board.addEventListener('contextmenu', (event) => event.preventDefault());
  board.addEventListener('dragstart', (event) => event.preventDefault());
  board.addEventListener('selectstart', (event) => event.preventDefault());
  // Safari must see this policy before a hold begins. Pointer capture handles
  // releases outside the board; these guards suppress callout/scroll gestures.
  for (const type of ['touchstart', 'touchmove']) board.addEventListener(type, (event) => {
    if (event.cancelable) event.preventDefault(); event.stopPropagation();
  }, { passive: false });
  window.addEventListener('blur', () => { clearMouse(); if (game.active) cancelHold(); });
  document.addEventListener('visibilitychange', () => {
    if (!active) return;
    if (document.hidden) {
      clearTimeout(clockTimer);
      cancelHold();
    } else {
      updateClock();
      schedule();
    }
  });
  function fresh(settings, next = false) {
    clearMessage();
    inspection = undefined;
    landing = false;
    game.cancel();
    releaseCapture();
    if (settings) game.configure(settings);
    else if (next) game.next();
    else game.reset();
    readout(); schedule();
  }

  const card = $('.paint-card');
  const title = $('#paint-card-title');
  const instructions = $('.paint-card-instructions');
  const report = $('.paint-report');
  const ready = $('[data-ready]');
  const cardActions = $('.paint-card-actions');
  let countdownTimer, clockTimer, advanceTimer, advanceAt, suspendedAt;

  function scheduleAdvance(delay) {
    advanceAt = performance.now() + delay;
    advanceTimer = setTimeout(advanceRound, delay);
  }

  function updateClock() {
    clearTimeout(clockTimer);
    if (!run || run.complete) {
      progress.hidden = true;
      placeClock();
      return;
    }
    progress.hidden = false;
    const elapsed = run.elapsedAt(suspendedAt ?? performance.now());
    clock.textContent = formatTime(elapsed);
    if (suspendedAt === undefined && !run.paused && !document.hidden) clockTimer = setTimeout(updateClock, 100 - elapsed % 100);
  }

  function canStartFromPanel() {
    return mobile.matches && !card.hidden && !cardActions.hidden;
  }
  function updateSessionButtons() {
    const practiceLabel = run && !run.complete ? 'resign' : 'practice';
    if (practiceButton.textContent !== practiceLabel) practiceButton.textContent = practiceLabel;
    modes.forEach(({ button, name }) => {
      const shortcut = canStartFromPanel() && selectedMode === button;
      button.disabled = !shortcut && selectedMode === button && (!!run || card.classList.contains('is-counting'));
      const label = shortcut ? `${name} · ${ready.textContent}` : name;
      if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
    });
  }

  function setPresentation(visible) {
    card.hidden = !visible;
    targetArea.inert = visible;
    layer.presentMessage(visible);
    $('.play-actions').inert = visible;
    $('.play-model').inert = visible;
    if (!visible) card.classList.remove('is-counting');
    updateSessionButtons();
  }

  function scrollToBoard() {
    if (!mobile.matches || window.scrollY <= 0) return false;
    window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
    return !reduced.matches;
  }

  function openCard(text, actionLabel, details = '', keyboard = false) {
    clearMouse();
    card.classList.remove('is-counting');
    title.hidden = !details;
    instructions.hidden = !details;
    instructions.textContent = details;
    title.textContent = text;
    report.hidden = !!details;
    $('[data-practice]').textContent = details ? 'nevermind' : 'practice';
    ready.textContent = actionLabel;
    cardActions.hidden = false;
    about.open = false;
    confetti?.remove();
    setPresentation(true);
    updateBest();
    // Keep Escape inside the game without preselecting a scorecard action.
    (keyboard ? ready : card).focus({ preventScroll: true });
    scrollToBoard();
  }

  function showReport() {
    lockSettings(false);
    const time = formatTime(run.elapsed);
    const accuracy = `${run.percent.toFixed(1)}%`;
    $('[data-remark]').hidden = run.timeAttack;
    $('[data-remark]').textContent = run.timeAttack ? '' : remarks[run.grade];
    $('[data-total]').textContent = run.timeAttack ? time : run.grade;
    $('.paint-mark svg').setAttribute('preserveAspectRatio', run.timeAttack ? 'none' : 'xMidYMid meet');
    $('[data-average]').hidden = run.timeAttack;
    $('[data-average]').textContent = accuracy;
    $('[data-summary] span:first-child').textContent = run.timeAttack ? 'grade' : 'time';
    $('[data-summary] span:last-child').textContent = run.timeAttack ? `${run.grade} · ${accuracy}` : time;
    $('[data-undos]').hidden = $('[data-points]').hidden = !run.timeAttack;
    if (run.timeAttack) {
      $('[data-undos] span').textContent = run.undos;
      $('[data-points] span').textContent = run.points.toLocaleString('en-US');
    }
    const rows = run.rounds.map(({ grade, percent, duration }, i) => {
      const row = document.createElement('li');
      row.innerHTML = `round 0${i + 1} <span>${grade}</span> <span>${run.timeAttack ? formatTime(duration) : percent.toFixed(1) + '%'}</span>`;
      return row;
    });
    report.querySelector('ol').replaceChildren(...rows);
    openCard('report card', 'again!');
  }

  function switchGame(nextGame) {
    clearMessage();
    game.cancel();
    releaseCapture();
    landing = false;
    inspection = undefined;
    game = nextGame;
    element.classList.toggle('time-attack', !!run?.timeAttack);
    $('.paint-round-total').textContent = `of ${run?.limit ?? PLAY_ROUNDS}`;
    placeClock();
    game.setMobile(mobile.matches);
    updateClock();
    grade.hidden = !run;
    readout(); schedule();
  }

  function lockSettings(locked) {
    for (const button of element.querySelectorAll('.paint-settings button')) button.disabled = locked;
  }

  function dismissCard(event) {
    if (suspendedAt === undefined) return backToPractice(event);
    clearTimeout(countdownTimer);
    // Between rounds the clock was already stopped. Restore the remaining
    // grade display time instead of starting the next round behind the card.
    if (!run.paused) run.started += performance.now() - suspendedAt;
    else if (!landing) scheduleAdvance(Math.max(0, advanceAt - suspendedAt));
    suspendedAt = undefined;
    selectedMode = run.timeAttack ? attackButton : playButton;
    selectChoice(sessionControl, run.timeAttack ? 2 : 1);
    restoreChoices(game);
    lockSettings(true);
    setPresentation(false);
    updateClock();
    updateBest();
    readout();
    schedule();
    board.focus({ preventScroll: true });
  }

  function backToPractice(event) {
    if (exit) finishNext(true);
    suspendedAt = undefined;
    lockSettings(false);
    clearTimeout(countdownTimer);
    clearTimeout(advanceTimer);
    selectedMode = undefined;
    setPresentation(false);
    selectChoice(sessionControl, 0);
    if (run) {
      run = undefined;
      restoreChoices(practice);
      switchGame(practice);
    } else { updateBest(); schedule(); }
    if (active) (event?.detail === 0 ? practiceButton : board).focus({ preventScroll: true });
  }

  practiceButton.addEventListener('click', event => { if (run || !card.hidden) backToPractice(event); });
  modes.forEach(({ button, name, instructions }, index) => button.addEventListener('click', event => {
    if (selectedMode === button && canStartFromPanel()) return startCountdown();
    if (selectedMode === button) return;
    if (exit) finishNext(true);
    if (game.active) cancelHold();
    clearTimeout(countdownTimer);
    clearTimeout(advanceTimer);
    if (run && !run.complete && suspendedAt === undefined) {
      suspendedAt = performance.now();
      updateClock();
    } else if (run?.complete && landing) {
      // Time attack can finish on release, before its last animation lands.
      saveBest();
    }
    lockSettings(false);
    selectedMode = button;
    selectChoice(sessionControl, index + 1);
    openCard(name, 'ready!', instructions, event.detail === 0);
  }));
  $('[data-practice]').addEventListener('click', dismissCard);
  element.addEventListener('keydown', event => {
    if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && active && !exit &&
        !event.altKey && !event.ctrlKey && !event.metaKey && !event.isComposing) {
      event.preventDefault();
      if (event.repeat) return;
      if (!card.hidden) {
        if (cardActions.hidden) return;
        if (event.key === 'ArrowRight') ready.click();
        else backToPractice(event);
      } else if (event.key === 'ArrowRight') {
        // The panel allows practice skips and locks unfinished competitive rounds.
        panelNext.click();
      } else if (!undoButton.disabled) {
        undoButton.click();
        board.focus({ preventScroll: true });
      }
      return;
    }
    if (event.key !== 'Escape') return;
    if (card.hidden) {
      if (game.active) cancelHold();
      return;
    }
    event.preventDefault();
    dismissCard(event);
  });
  ready.addEventListener('click', startCountdown);
  function startCountdown() {
    lockSettings(true);
    const timeAttack = selectedMode === attackButton;
    if (mobile.matches) subtitle.hidden = true;
    clearMessage();
    instructions.hidden = report.hidden = cardActions.hidden = true;
    card.classList.add('is-counting');
    updateSessionButtons();
    title.textContent = '';
    title.hidden = false;
    // Hiding the ready button would otherwise send Escape to site navigation.
    title.focus({ preventScroll: true });
    const scroll = scrollToBoard();
    function count(value) {
      if (value > 0) {
        title.textContent = value;
        layer.pulseCountdown(pulseStrength(98));
        if (!reduced.matches) title.animate({ scale: [1.15, 1], opacity: [0, 1] }, { duration: 200, easing: 'ease-out' });
        countdownTimer = setTimeout(() => count(value - 1), 1000);
        return;
      }
      const next = new PaintingGame(Math.random, mobile.matches, timeAttack);
      // Report-card choices belong to the next run, leaving practice intact.
      next.configure(selectedSettings());
      suspendedAt = undefined;
      run = new PaintingRun(performance.now(), timeAttack);
      setPresentation(false);
      switchGame(next);
      board.focus({ preventScroll: true });
      announce('Round one. Go!');
    }
    if (scroll && !reduced.matches) countdownTimer = setTimeout(() => count(3), 400);
    else count(3);
  }

  function restoreChoices(settings) {
    for (const key of settingKeys) {
      const button = $(`[data-${key}="${settings[key]}"]`);
      const group = button.closest('.play-choice');
      if (group.dataset.color && button.getAttribute('aria-pressed') === 'true') continue;
      selectChoice(group, [...group.querySelectorAll('button')].indexOf(button));
    }
  }
  restoreChoices(practice);
  for (const key of settingKeys) {
    const group = $(`[data-${key}]`).closest('.play-choice');
    const buttons = [...group.querySelectorAll('button')];
    buttons.forEach((button, i) => button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      selectChoice(group, i);
      if (run) { updateBest(); return; }
      if (key === 'difficulty') {
        game.configure({ difficulty: button.dataset.difficulty });
        updateGuides(game.target.balls);
        readout();
        if (card.hidden && !inspection && !showingMiss) showMessage(descriptions[game.difficulty]);
      } else fresh({ [key]: button.dataset[key] });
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

  function retryShape() {
    if (run?.timeAttack) run.undos += game.balls.length;
    fresh();
    if (document.activeElement === document.body) board.focus({ preventScroll: true });
  }
  $('[data-action="retry"]').addEventListener('click', event => {
    animateArrow(event.currentTarget);
    retryShape();
  });
  function finishNext(interrupted = false) {
    const { animations, focusBoard } = exit;
    exit = undefined;
    for (const animation of animations) animation.cancel();
    $('.play-actions').inert = $('.paint-settings').inert = resultArea.inert = false;
    // The last score gets the same hold and exit, but no new target or clock.
    if (run?.complete) {
      resultArea.hidden = true;
      if (!interrupted) showReport();
      return;
    }
    fresh(null, true);
    if (run) {
      run.resume(performance.now());
      updateClock();
    }
    if (active && focusBoard) board.focus({ preventScroll: true });
  }

  function startShapeExit() {
    exit.motion = shapeMotion(true);
    layer.shrink(exit.motion);
  }

  function advanceRound(event) {
    if (exit || panelNext.disabled) return;
    clearTimeout(advanceTimer);
    clearMessage();
    const animations = [];
    exit = { animations, focusBoard: event ? event.detail === 0 : document.activeElement === nextButton };
    if (reduced.matches) { finishNext(); return; }

    cancelHold();
    clearMouse();
    $('.play-actions').inert = $('.paint-settings').inert = resultArea.inert = true;
    resultArea.getAnimations().forEach(animation => animation.finish());
    confetti?.remove();
    entrance = undefined;
    if (event?.currentTarget === panelNext) {
      const slide = { duration: shapeDuration, easing: 'ease-in-out', fill: 'forwards' };
      animations.push(panelArrow.animate({ translate: ['0', '140%'] }, slide));
      animations.push(incomingArrow.animate({ translate: ['-140%', '0'] }, slide));
    }
    if (resultArea.hidden) startShapeExit();
    else {
      // Let the score clear the button's clipped edge before moving either layer.
      exit.scoreSlide = resultContent.animate(
        { translate: ['0', 'calc(100% + 20px)'] },
        { duration: 150, easing: 'linear', fill: 'forwards' },
      );
      animations.push(exit.scoreSlide);
    }
    schedule();
  }
  panelNext.addEventListener('click', advanceRound);
  nextButton.addEventListener('click', event => {
    if (run?.timeAttack && !run.paused) retryShape();
    else advanceRound(event);
  });
  undoButton.addEventListener('click', event => {
    cancelHold();
    const lastBall = game.balls.at(-1);
    if (!game.undo()) return;
    if (run?.timeAttack) run.undos++;
    if (run?.paused) {
      clearTimeout(advanceTimer);
      run.reopen(game.round, performance.now());
      updateClock();
    }
    layer.undo(lastBall);
    landing = !run?.timeAttack && game.balls.length > 0;
    animateArrow(event.currentTarget);
    readout(); schedule();
    announce('Last ball removed.');
  });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(board);
  window.addEventListener('resize', resize);
  return {
    element, get game() { return game; },
    start() {
      active = true;
      subtitle.hidden = mobile.matches && !!(inspection || game.result);
      layer.start();
      placeNoiseControl();
      readout(); resize(); schedule();
    },
    stop() {
      if (!active) return;
      active = false;
      if (exit) finishNext(true);
      if (!card.hidden || run) backToPractice();
      clearMessage();
      updateHover(null);
      clearMouse();
      cancelHold();
      confetti?.remove();
      layer.stop();
      noiseHome.after(noiseControl);
    },
  };
}
