import { createParticleNoise, getParticleSettings } from './particle-noise.js?v=24';
import { createGridTextWash } from './grid-text-wash.js?v=16';
import { createContrastInk } from './contrast-ink.js?v=2';
import { createMobileMetaballs } from './mobile-metaballs.js?v=18';
import { renderOptions as ballOptions, defaultRadius, sizedRadius, contactRadius, touchDiameter, TouchSizeHistory, snapPoint, coarsePointerQuery, variableSizingAvailable, noiseOpacity, noiseRefreshRate, noiseDensity } from './ball-settings.js?v=28';

// All art direction lives here so the notebook pattern is easy to tune.
const settings = {
  spacing: 24,
  crossRadius: 2.2,
  accentRadius: 3.2,
  accentSpinScale: 1.3,
  accentEvery: 4,
  ink: '167, 58, 53',
  hoverInk: [94, 117, 69],
  crossOpacity: 0.23,
  crossOpacityMin: 0,
  crossOpacityMax: 0.33,
  crossDimThreshold: 0.45,
  accentOpacity: 0.8,
  accentColors: ['164, 120, 39', '94, 117, 69', '108, 160, 187', '167, 58, 53', '40, 39, 36'],
  circleColors: ['164, 120, 39', '94, 117, 69', '108, 160, 187', '167, 58, 53', '255, 221, 0'],
  duration: 1000,
  clickRadius: 24,
  hoverRadius: 150,
  hoverOpacityBoost: 0.7,
  dotHoverRadius: 65,
  dotRadius: 0.85,
  returnDuration: 1400,
  circleDuration: 2400,
  snapDuration: 500,
  circleOpacity: 0.38,
  overlayOpacity: 0.45,
  lightOverlapOpacity: 0.40,
  maskOpacityBoost: 1.35,
  circleHold: 1500,
  circleShrink: 700,
  paintingShrink: 420,
  liquidTransitionDuration: 200,
  liquidOverlayDuration: 180,
  liquidRippleDuration: 630,
  liquidRippleDelay: 140,
  liquidRipplePeak: 129.5,
  liquidRippleAmplitude: 4.8,
};

const canvas = document.querySelector('#graph-paper');
const ctx = canvas.getContext('2d');
// On iOS, keep the complete animated background in document content.
// One canvas preserves the grid, paper, and metaballs’ original compositing.
const stickyGridTest = CSS.supports('-webkit-touch-callout', 'none') &&
  matchMedia('(max-width: 800px), (pointer: coarse)').matches;
if (stickyGridTest) {
  document.documentElement.classList.add('sticky-grid-test');
  const layer = document.createElement('div');
  layer.className = 'sticky-grid-layer'; layer.setAttribute('aria-hidden', 'true');
  document.body.prepend(layer); layer.append(canvas);
  // Keep project backgrounds in document content under Safari's toolbar.
  // Native scroll timelines also follow momentum scrolling between JS frames.
  const nativeTimeline = CSS.supports('animation-timeline: scroll(root)');
  function syncGridPosition() {
    if (document.documentElement.dataset.view !== 'project') {
      canvas.style.removeProperty('--grid-travel');
      canvas.style.removeProperty('transform');
      return;
    }
    if (nativeTimeline) {
      const travel = Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight);
      canvas.style.setProperty('--grid-travel', travel + 'px');
    } else {
      canvas.style.transform = `translate3d(0, ${window.scrollY}px, 0)`;
    }
  }
  if (nativeTimeline) {
    new ResizeObserver(syncGridPosition).observe(document.body);
    window.addEventListener('resize', syncGridPosition);
  } else {
    window.addEventListener('scroll', syncGridPosition, { passive: true });
  }
  document.addEventListener('portfolio-view-change', syncGridPosition);
  syncGridPosition();
}
const gridCtx = ctx;
const updateContrastInk = createContrastInk(canvas, () => circleBounds(ballOptions.overlay ? 0 : 1));
const drawTextWash = createGridTextWash(() => { if (motion.matches) restart(); });
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const mobileRendering = matchMedia('(max-width: 600px), (pointer: coarse)');
let width = 0;
let height = 0;
let accents = [];
let crosses = [];
let dots = [];
const backgroundCircles = [];
let circles = backgroundCircles;
let painting;
const blobCanvas = document.createElement('canvas');
const blobCtx = blobCanvas.getContext('2d');
let liquidTransition = { from: ballOptions.overlay ? 0 : 1, to: ballOptions.overlay ? 0 : 1, start: 0 };

function liquidity(now) {
  if (painting) return 1;
  if (motion.matches) return liquidTransition.to;
  const toOverlay = liquidTransition.to === 0;
  const duration = toOverlay ? settings.liquidOverlayDuration : settings.liquidTransitionDuration;
  const progress = Math.max(0, Math.min(1, (now - liquidTransition.start) / duration));
  const eased = toOverlay ? progress ** 1.5 : progress ** 3;
  return liquidTransition.from + (liquidTransition.to - liquidTransition.from) * eased;
}

function rippleProfile() {
  return {
    phase: Math.random() * Math.PI * 2,
    speed: .78 + Math.random() * .44,
    strength: .65 + Math.random() * .4,
    duration: .3 + Math.random() * .8,
    direction: Math.random() < .5 ? -1 : 1,
  };
}

function liquidRipple(now, durationScale = 1) {
  if (painting) return 0;
  if (motion.matches || liquidTransition.to !== 1 || liquidTransition.from >= 1) return 0;
  const time = (now - liquidTransition.start - settings.liquidRippleDelay) / (settings.liquidRippleDuration * durationScale);
  if (time <= 0 || time >= 1) return 0;
  const peak = settings.liquidRipplePeak / settings.liquidRippleDuration;
  if (time <= peak) return 0.45 * Math.sin(time / peak * Math.PI / 2);
  const decay = (time - peak) / (1 - peak);
  return 0.45 * (Math.exp(-3.5 * decay) - Math.exp(-3.5)) / (1 - Math.exp(-3.5));
}
const grainCanvas = document.createElement('canvas');
grainCanvas.width = grainCanvas.height = 128;
const grainCtx = grainCanvas.getContext('2d');
let grainImage;
const grainTiles = new WeakMap();
const pebbleTiles = new WeakMap();
const particleLayer = document.createElement('canvas');
const particleContext = particleLayer.getContext('2d');

function circleBounds(liquid) {
  let left = width, top = height, right = 0, bottom = 0;
  for (const circle of circles) {
    const radius = circle.renderRadius;
    // Allow for the full liquid field, ripple, and antialiasing at the edge.
    const reach = liquid === 0 ? radius + 2 : radius * 2.25 + settings.liquidRippleAmplitude * 2 + 4;
    left = Math.min(left, circle.renderX - reach);
    top = Math.min(top, circle.renderY - reach);
    right = Math.max(right, circle.renderX + reach);
    bottom = Math.max(bottom, circle.renderY + reach);
  }
  const x = Math.max(0, Math.floor(left));
  const y = Math.max(0, Math.floor(top));
  const w = Math.min(width, Math.ceil(right)) - x;
  const h = Math.min(height, Math.ceil(bottom)) - y;
  if (w <= 0 || h <= 0) return null;
  return { x, y, w, h };
}

function prepareParticleLayer(liquid) {
  // The texture is generated at CSS-pixel scale, so a Retina mask adds bandwidth
  // without adding texture detail. Desktop retains its higher-resolution mask.
  const layerWidth = mobileRendering.matches ? Math.ceil(width) : canvas.width;
  const layerHeight = mobileRendering.matches ? Math.ceil(height) : canvas.height;
  const scaleX = layerWidth / width;
  const scaleY = layerHeight / height;
  if (particleLayer.width !== layerWidth || particleLayer.height !== layerHeight) {
    particleLayer.width = layerWidth;
    particleLayer.height = layerHeight;
  }
  particleContext.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  const bounds = circleBounds(liquid);
  if (!bounds) return null;
  const { x, y, w, h } = bounds;
  particleContext.clearRect(x, y, w, h);
  particleContext.save();
  particleContext.beginPath();
  particleContext.rect(x, y, w, h);
  particleContext.clip();
  return { x, y, w, h, scaleX, scaleY };
}

const noiseLayer = document.createElement('canvas');
const noiseContext = noiseLayer.getContext('2d');
const noiseStamp = document.createElement('canvas');
const stampContext = noiseStamp.getContext('2d');
let noiseLayerState;
let paintPebbles;

function drawNoiseStamp(circle, bounds, liquid, mask, density) {
  const { x, y, w, h } = bounds;
  const radius = circle.renderRadius;
  const reach = radius * (1 + .65 * liquid) + (liquid > 0 ? settings.liquidRippleAmplitude : 0);
  const left = Math.max(x, Math.floor(circle.renderX - reach));
  const top = Math.max(y, Math.floor(circle.renderY - reach));
  const stampWidth = Math.min(x + w, Math.ceil(circle.renderX + reach)) - left;
  const stampHeight = Math.min(y + h, Math.ceil(circle.renderY + reach)) - top;
  if (stampWidth <= 0 || stampHeight <= 0) return;
  if (noiseStamp.width < stampWidth) noiseStamp.width = stampWidth;
  if (noiseStamp.height < stampHeight) noiseStamp.height = stampHeight;

  stampContext.clearRect(0, 0, stampWidth, stampHeight);
  stampContext.save();
  // Keep the repeating texture aligned to the page while the ball moves.
  stampContext.translate(-left, -top);
  if (ballOptions.particles && painting && mobileRendering.matches) {
    // Generate one tile per refresh, sampling a different offset for each mark.
    paintPebbles ??= createParticleNoise(stampContext);
    const pattern = paintPebbles(circle.noiseFrame - circle.noiseSeed, mask, density);
    pattern.setTransform(new DOMMatrix().translate(circle.noiseSeed, circle.noiseSeed * 17));
    stampContext.fillStyle = pattern;
  } else if (ballOptions.particles) {
    let pebbleTile = pebbleTiles.get(circle);
    if (!pebbleTile) {
      pebbleTile = createParticleNoise(stampContext);
      pebbleTiles.set(circle, pebbleTile);
    }
    stampContext.fillStyle = pebbleTile(circle.noiseFrame, mask, density);
  } else {
    stampContext.fillStyle = grainTile(circle, true, 0, density);
  }
  if (liquid === 0) {
    stampContext.beginPath();
    stampContext.arc(circle.renderX, circle.renderY, radius, 0, Math.PI * 2);
    stampContext.fill();
  } else {
    stampContext.fillRect(left, top, stampWidth, stampHeight);
    const gradient = stampContext.createRadialGradient(
      circle.renderX, circle.renderY, radius, circle.renderX, circle.renderY, reach);
    gradient.addColorStop(0, '#000');
    gradient.addColorStop(1, 'transparent');
    stampContext.globalCompositeOperation = 'destination-in';
    stampContext.fillStyle = gradient;
    stampContext.fillRect(left, top, stampWidth, stampHeight);
  }
  stampContext.restore();
  noiseContext.drawImage(noiseStamp, 0, 0, stampWidth, stampHeight,
    left - x, top - y, stampWidth, stampHeight);
}

function prepareNoiseLayer(bounds, liquid, mask, density) {
  const { x, y, w, h } = bounds;
  const recipe = ballOptions.particles ? getParticleSettings() : null;
  const previous = noiseLayerState;
  if (previous && previous.x === x && previous.y === y && previous.w === w && previous.h === h &&
      previous.liquid === liquid && previous.mask === mask && previous.density === density &&
      previous.recipe === recipe && previous.stamps.length === circles.length &&
      circles.every((circle, index) => {
        const stamp = previous.stamps[index];
        return stamp.circle === circle && stamp.x === circle.renderX && stamp.y === circle.renderY &&
          stamp.radius === circle.renderRadius && stamp.frame === circle.noiseFrame;
      })) return;

  if (noiseLayer.width < w) noiseLayer.width = w;
  if (noiseLayer.height < h) noiseLayer.height = h;
  noiseContext.clearRect(0, 0, w, h);
  for (const circle of circles) drawNoiseStamp(circle, bounds, liquid, mask, density);
  noiseLayerState = {
    x, y, w, h, liquid, mask, density, recipe,
    stamps: circles.map((circle) => ({
      circle, x: circle.renderX, y: circle.renderY, radius: circle.renderRadius, frame: circle.noiseFrame,
    })),
  };
}

function drawParticleLayer(composite, bounds, liquid, mask, opacity, density) {
  const { x, y, w, h, scaleX, scaleY } = bounds;
  const region = [x * scaleX, y * scaleY, w * scaleX, h * scaleY, x, y, w, h];
  ctx.save();
  ctx.globalCompositeOperation = composite;
  if (!mask) ctx.drawImage(particleLayer, ...region);

  prepareNoiseLayer(bounds, liquid, mask, density);

  // Composite the whole texture once against the ball silhouette.
  particleContext.globalCompositeOperation = mask ? 'destination-in' : 'source-in';
  particleContext.globalAlpha = opacity;
  particleContext.drawImage(noiseLayer, 0, 0, w, h, x, y, w, h);
  particleContext.restore();

  if (!mask) ctx.globalCompositeOperation = getParticleSettings().blend;
  ctx.drawImage(particleLayer, ...region);
  ctx.restore();
}
let blobBuffers;
let blobNoiseOwners;
let blobPixels;
let blobGeometryKey = '';
let blobGrainKey;
let frame;
let previousTime;
let mobileMetaballs;
let mobileGPUAttempted = false;
function prepareMobileMetaballs() {
  if (mobileGPUAttempted || !mobileRendering.matches || document.hidden) return;
  mobileGPUAttempted = true;
  mobileMetaballs = createMobileMetaballs();
}
// Compile before the first tap when the browser has idle time.
if ('requestIdleCallback' in window) window.requestIdleCallback(prepareMobileMetaballs, { timeout: 1500 });
else setTimeout(prepareMobileMetaballs, 300);
const crossBuckets = Array.from({ length: 9 * 33 }, () => []);
let crossStyles = [];
const pointer = { x: 0, y: 0, active: false };
const sizePreview = document.querySelector('.ball-size-preview');
let heldPointer;
let contactDiagnostics;
const contactReadings = { event: 'waiting for a touch', touch: '—', pointer: '—', used: '—' };
let diagnosticTime = 0;
let releasedBall;
let baseInk = settings.ink.split(',').map(Number);
let darkTheme = false, paperColor;
function syncTheme() {
  paperColor = getComputedStyle(document.documentElement).getPropertyValue('--page-background').trim();
  darkTheme = document.documentElement.dataset.theme === 'dark';
  settings.ink = darkTheme ? '210, 135, 120' : '167, 58, 53';
  settings.hoverInk = darkTheme ? [162, 184, 135] : [94, 117, 69];
  baseInk = settings.ink.split(',').map(Number);
  crossStyles = Array.from({ length: 9 * 33 }, (_, index) => {
    const tint = Math.floor(index / 33) / 8;
    const opacity = (index % 33) / 32;
    const ink = baseInk.map((channel, i) => Math.round(channel + (settings.hoverInk[i] - channel) * tint));
    return `rgba(${ink.join(',')}, ${opacity})`;
  });
}
document.addEventListener('portfolio-theme-change', () => { syncTheme(); restart(); });
syncTheme();

function updateHighlight(mark, dt, radius = settings.hoverRadius) {
  let target = 0;
  if (pointer.active && !motion.matches) {
    const dx = mark.x - pointer.x;
    const dy = mark.y - pointer.y;
    const distance = Math.hypot(dx, dy);
    const proximity = Math.max(0, 1 - distance / radius);
    target = settings.hoverOpacityBoost * proximity ** 2;
  }
  const current = mark.highlight || 0;
  const response = 1 - Math.exp(-dt / (target > current ? 100 : settings.returnDuration));
  mark.highlight = motion.matches ? 0 : current + (target - current) * response;
}

function line(x, y, angle, radius) {
  const dx = Math.cos(angle) * radius;
  const dy = Math.sin(angle) * radius;
  gridCtx.moveTo(x - dx, y - dy);
  gridCtx.lineTo(x + dx, y + dy);
}

function placePoint(x, y) {
  return ballOptions.snap ? snapPoint(x, y, width, height, settings.spacing * settings.accentEvery) : { x, y };
}

function enforceBallLimit(now) {
  const active = circles.filter((circle) => circle.retireAt === undefined);
  for (const circle of active.slice(0, Math.max(0, active.length - ballOptions.ballLimit))) circle.retireAt = now;
}

function circleDestination(circle, now) {
  const transition = circle.snapTransition;
  if (!transition || motion.matches) return { x: circle.x, y: circle.y };
  const progress = Math.max(0, Math.min(1, (now - transition.start) / settings.snapDuration));
  // A short lead-in, a small overshoot, then a quick, smooth settle.
  const peak = 0.72;
  const overshoot = 0.08;
  const segment = progress < peak ? progress / peak : (progress - peak) / (1 - peak);
  const lead = segment ** 2;
  const smooth = progress < peak
    ? lead * lead * (3 - 2 * lead)
    : segment * segment * (3 - 2 * segment);
  const eased = progress < peak ? (1 + overshoot) * smooth : 1 + overshoot * (1 - smooth);
  if (progress === 1) circle.snapTransition = undefined;
  return {
    x: transition.x + (circle.x - transition.x) * eased,
    y: transition.y + (circle.y - transition.y) * eased,
  };
}

function retargetCircles(now) {
  for (const circle of circles) {
    const from = circleDestination(circle, now);
    const target = placePoint(circle.originalX, circle.originalY);
    circle.x = target.x;
    circle.y = target.y;
    circle.snapTransition = motion.matches ? undefined : { ...from, start: now };
  }
}

function spinAccent(x, y) {
  if (motion.matches) return;
  const accent = accents.find((accent) => Math.hypot(x - accent.x, y - accent.y) <= settings.clickRadius);
  if (!accent) return;
  const now = performance.now();
  // Let an in-progress turn finish instead of snapping back on repeated taps.
  if (now >= accent.start && now < accent.start + settings.duration) return;
  accent.start = now;
}

function circleTravel(phase) {
  return phase < 0.25 ? phase * (16 / 7)
    : 1 - (3 / 7) * ((1 - phase) / 0.75) ** 4;
}

function addCircle(x, y, radius = defaultRadius(width), mark) {
  const originalX = x;
  const originalY = y;
  if (!mark) ({ x, y } = placePoint(x, y));
  const margin = radius * 1.15 + 4;
  const edge = Math.floor(Math.random() * 4);
  const startX = edge === 0 ? -margin : edge === 1 ? width + margin : x;
  const startY = edge === 2 ? -margin : edge === 3 ? height + margin : y;
  // Lock travel time at launch so tuning cannot rewind a ball already in flight.
  const duration = mark ? painting.tuning.flight : settings.circleDuration;
  const start = performance.now() - (mark?.starter ? duration : 0);
  circles.push({ mark, duration, startX, startY, x, y, originalX, originalY, radius, wobblePhase: Math.random() * Math.PI * 2, start,
    noiseSeed: Math.floor(Math.random() * 4096), noiseFrame: 0,
    group: { shrinkAt: start + settings.circleDuration + settings.circleHold },
    color: settings.circleColors[Math.floor(Math.random() * settings.circleColors.length)] });
  if (mark) return;
  if (ballOptions.countLimited) enforceBallLimit(start);
  else if (circles.length > 30) circles.shift();
}

// Only the target and scoring use board coordinates. All placed marks use
// the same flight, palette, liquid field and noise as the homepage.
export function createPaintingLayer(board, units, tuning, about, mobileLayout) {
  const marks = [];
  const previews = [sizePreview];
  let countdownPulse;
  const paragraphs = Array.from(about.querySelectorAll('p'), p => p.textContent);
  let help;
  let needsProjection = true;
  function bounds() {
    const rect = board.getBoundingClientRect();
    return { left: rect.left, top: rect.top - canvasTop(), scale: rect.width / units };
  }
  function position(mark, box) {
    return { x: box.left + mark.x * box.scale, y: box.top + mark.y * box.scale };
  }
  function invalidate() {
    needsProjection = true;
    if (motion.matches && painting === layer) restart();
  }
  const layer = {
    tuning,
    start() {
      painting = layer;
      sizePreview.classList.add('paint-preview');
      circles = marks;
      Object.assign(ballOptions, { overlay: false, variableSize: true });
      window.addEventListener('scroll', invalidate, true);
      window.visualViewport?.addEventListener('resize', invalidate);
      invalidate();
    },
    stop() {
      if (painting !== layer) return;
      window.removeEventListener('scroll', invalidate, true);
      window.visualViewport?.removeEventListener('resize', invalidate);
      painting = undefined;
      circles = backgroundCircles;
      delete ballOptions.overlay;
      delete ballOptions.variableSize;
      for (const preview of previews.splice(1)) preview.remove();
      sizePreview.hidden = true;
      sizePreview.classList.remove('paint-preview');
      sizePreview.style.removeProperty('transform');
      sizePreview.style.removeProperty('opacity');
      sizePreview.style.removeProperty('border-radius');
      if (motion.matches) restart();
    },
    landed(mark) {
      return motion.matches || marks.some(circle => circle.mark === mark && circle.landed);
    },
    hasMark(mark) {
      return marks.some(circle => circle.mark === mark);
    },
    undo(mark, afterFlight = false) {
      if (motion.matches) return;
      const circle = marks.find(item => item.mark === mark);
      if (circle) circle.retireAt = afterFlight ? circle.start + circle.duration : performance.now();
    },
    sync(balls, finalStrength, entrance) {
      if (painting !== layer) return;
      // Undone balls finish shrinking independently of any replacement throws.
      let shared = 0;
      let changed = false;
      for (let i = marks.length - 1; i >= 0; i--) {
        if (marks[i].retireAt !== undefined && !motion.matches) continue;
        if (balls.includes(marks[i].mark)) shared++;
        else {
          marks.splice(i, 1);
          changed = true;
        }
      }
      // In X the score arrives only after the last mark has landed.
      const last = marks.at(-1);
      if (finalStrength && last && last.mark === balls.at(-1) && last.pulseStrength === undefined) {
        last.pulseStrength = finalStrength;
      }
      if (!changed && shared === balls.length) return;
      if (shared < balls.length) {
        const box = bounds();
        for (const mark of balls.slice(shared)) {
          const { x, y } = position(mark, box);
          addCircle(x, y, mark.r * box.scale, mark);
          if (mark.starter && entrance) marks.at(-1).shapeMotion = entrance;
          if (mark === balls.at(-1)) marks.at(-1).pulseStrength = finalStrength;
          if (!mark.starter) spinAccent(x, y);
        }
      }
      invalidate();
    },
    presentMessage(visible) {
      layer.presenting = visible;
      countdownPulse = undefined;
      invalidate();
    },
    pulseCountdown(strength) {
      if (motion.matches) return;
      const box = bounds();
      const radius = units * box.scale / 2;
      const colors = settings.circleColors.filter(color => color !== countdownPulse?.color);
      countdownPulse = {
        x: box.left + radius, y: box.top + radius, radius: radius / 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        pulseStrength: strength, start: performance.now(),
      };
    },
    drawPulse(now) {
      if (layer.presenting) {
        if (countdownPulse && !motion.matches) drawPaintPulse(countdownPulse, now - countdownPulse.start, 1000);
        return;
      }
      const circle = marks.at(-1);
      if (!circle?.pulseStrength || circle.retireAt !== undefined || !layer.settled) return;
      circle.pulseStart ??= now;
      if (motion.matches || !drawPaintPulse(circle, now - circle.pulseStart)) circle.pulseStrength = 0;
    },
    get settled() {
      return motion.matches || marks.every(circle => circle.retireAt !== undefined || circle.mark.starter || circle.landed);
    },
    shrink(transition) {
      for (const circle of marks) {
        if (circle.retireAt !== undefined) continue;
        circle.retireAt = transition.start;
        circle.shapeMotion = transition;
        circle.retireDuration = transition.duration;
      }
      needsProjection = true;
    },
    get showingHelp() {
      return about.open && !mobileLayout.matches;
    },
    layoutHelp() {
      if (!layer.showingHelp) return;
      const sliding = document.documentElement.classList.contains('is-navigating');
      if (!help || needsProjection || sliding) {
        const { left, top, scale } = bounds();
        const side = scale * units;
        if (!side) return;
        const size = side < 340 ? 12 : 13;

        const width = Math.min(440, window.innerWidth - 32, Math.max(300, side - 16));
        const font = `${size}px ${getComputedStyle(board).fontFamily}`;
        ctx.save();
        ctx.font = font;
        const lines = [];
        for (const paragraph of paragraphs) {
          let line = '';
          for (const word of paragraph.split(' ')) {
            const next = line ? line + ' ' + word : word;
            if (ctx.measureText(next).width > width) {
              lines.push(line);
              line = word;
            } else line = next;
          }
          lines.push(line, '');
        }
        lines.pop();
        const widths = lines.map(line => ctx.measureText(line).width);
        ctx.restore();
        const lineHeight = Math.min(size * 1.45, (side - 8) / lines.length);
        help = { lines, widths, font, lineHeight, x: left + (side - width) / 2, y: top + (side - lines.length * lineHeight) / 2 };
        if (!marks.length) needsProjection = sliding;
      }
      return help;
    },
    drawHelp() {
      ctx.save();
      ctx.font = help.font;
      ctx.textBaseline = 'top';
      ctx.fillStyle = darkTheme ? '#b3aa9d' : '#655c54';
      ctx.globalAlpha = .75;
      help.lines.forEach((line, i) => ctx.fillText(line, help.x, help.y + i * help.lineHeight));
      ctx.restore();
    },
    project() {
      if (!marks.length) return;
      // Track the target during the slide, then reuse its settled geometry.
      const sliding = document.documentElement.classList.contains('is-navigating');
      if (!needsProjection && !sliding) return;
      needsProjection = sliding;
      const box = bounds();
      for (const circle of marks) {
        const point = position(circle.mark, box);
        circle.x = point.x;
        circle.y = point.y;
        circle.radius = circle.mark.r * box.scale;
        if (circle.shapeMotion) circle.pivot = position(circle.shapeMotion.center, box);
      }
    },
    preview(holds, shapeFor) {
      if (painting !== layer) return;
      // Share one layout read across all fingers and reuse previews between holds.
      let index = 0;
      if (holds) {
        const box = bounds();
        for (const mark of holds) {
          if (!previews[index]) {
            const extra = sizePreview.cloneNode();
            sizePreview.after(extra);
            previews.push(extra);
          }
          const preview = previews[index++];
          preview.hidden = false;
          showSizePreview(position(mark, box), mark.r * box.scale, preview);
          const { angle, stretch, bend, opacity } = shapeFor(mark);
          const a = 50 + bend * 50, b = 100 - a;
          preview.style.transform = `translate(-50%, -50%) rotate(${angle}rad) scale(${stretch}, ${1 / stretch})`;
          preview.style.borderRadius = `${a}% ${b}% ${a}% ${b}% / ${b}% ${a}% ${b}% ${a}%`;
          preview.style.opacity = layer.showingHelp ? .1 : opacity;
        }
      }
      for (; index < previews.length; index++) previews[index].hidden = true;
    },
    invalidate,
  };
  return layer;
}

function drawPaintPulse({ x, y, radius, color, pulseStrength: strength }, elapsed, duration = 720 + 760 * strength) {
  const t = elapsed / duration;
  if (t >= 1) return false;

  const corner = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const local = radius + 44;
  const limit = local + (corner * 1.35 - local) * strength;
  // The front crosses the target distance in half the duration. Keep moving
  // the gradient past the limit so each point gets the same linear fade.
  const front = 2 * t * limit;
  if (front <= 0) return true;
  const tail = Math.max(0, front - limit);
  const wash = ctx.createRadialGradient(x, y, tail, x, y, front);
  wash.addColorStop(0, `rgba(${color}, ${Math.max(0, 1 - 2 * t)})`);
  wash.addColorStop(1, `rgb(${color})`);
  ctx.save();
  ctx.globalCompositeOperation = darkTheme ? 'screen' : 'multiply';
  ctx.globalAlpha = .085 + .075 * strength;
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.arc(x, y, Math.min(front, limit), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return true;
}

function shrinkAt(circle) {
  if (circle.mark) return circle.retireAt ?? Infinity;
  return circle.retireAt ?? (ballOptions.countLimited ? Infinity : circle.group.shrinkAt);
}

function shrinkDuration(circle) {
  return circle.mark ? (circle.retireDuration ?? settings.paintingShrink) : settings.circleShrink;
}

function shrinkProgress(start, now, duration, paint = false) {
  const progress = Math.max(0, Math.min(1,
    (now - start) / duration));
  // Individual undo and miss animations keep their smooth start and finish.
  if (paint) return progress * progress * (3 - 2 * progress);
  return progress < 0.5
    ? 16 * progress ** 5
    : 1 - (-2 * progress + 2) ** 5 / 2;
}

function shrinkingRadius(circle, now) {
  const eased = shrinkProgress(shrinkAt(circle), now, shrinkDuration(circle), !!circle.mark);
  if (circle.mark) return circle.radius * (1 - eased);
  return circle.radius + (0.5 - circle.radius) * eased;
}

function grainSample(index, frame) {
  let seed = Math.imul(index + 1, 374761393) ^ Math.imul(frame + 1, 668265263);
  seed = Math.imul(seed ^ (seed >>> 13), 1274126177);
  return ((seed ^ (seed >>> 16)) >>> 0) / 4294967295;
}

function liquidGrain(index, frame, density) {
  if (density < 1 && grainSample(index, frame + 16384) >= density) return 0;
  return 3 * grainSample(index, frame) + grainSample(index, frame + 8192) - 2;
}

function grainTile(circle, mask, strength, density) {
  const frame = circle.noiseFrame;
  const key = `${frame}|${mask}|${strength}|${density}`;
  const cached = grainTiles.get(circle);
  if (key !== cached?.key) {
    const image = grainImage ??= grainCtx.createImageData(grainCanvas.width, grainCanvas.height);
    for (let i = 0; i < image.data.length; i += 4) {
      const first = grainSample(i, frame);
      const second = grainSample(i + 1, frame);
      const sample = ((2 * first - 1) + (first + second - 1)) / 2;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = sample > 0 ? 255 : 0;
      const alpha = mask ? second * 255 : Math.round(Math.abs(sample) * strength * 1.5);
      image.data[i + 3] = grainSample(i + 2, frame) < density ? alpha : 0;
    }
    grainCtx.putImageData(image, 0, 0);
    const pattern = grainCtx.createPattern(grainCanvas, 'repeat');
    grainTiles.set(circle, { key, pattern });
    return pattern;
  }
  return cached.pattern;
}

function drawCircles(now) {
  if (painting?.presenting) return;
  painting?.project();
  const liquid = liquidity(now);
  // Keep the shared render gate open for the longest allowed group. Each
  // group supplies its own envelope, including a complete stop at its end.
  const ripple = liquidRipple(now, 1.1) > 0 ? 1 : 0;
  const rippleTime = (now - liquidTransition.start - settings.liquidRippleDelay) / settings.liquidRippleDuration;
  for (let i = circles.length - 1; i >= 0; i--) {
    if (now >= shrinkAt(circles[i]) + shrinkDuration(circles[i])) circles.splice(i, 1);
  }
  if (!circles.length) {
    noiseLayerState = undefined;
    return;
  }
  const refreshRate = noiseRefreshRate();
  // Keep independent seeds but refresh together, so each ball doesn't
  // trigger a separate redraw of the entire painting.
  const mobilePaint = painting && mobileRendering.matches;
  for (const circle of circles) {
    if (motion.matches || circle.noiseFrame === 0) circle.noiseFrame = circle.noiseSeed + 1;
    if (!motion.matches && ballOptions.noiseAnimated) {
      circle.noiseFrame = circle.noiseSeed + 1 + Math.floor(Math.max(0, mobilePaint ? now : now - circle.start) * refreshRate / 1000);
    }
    const phase = motion.matches ? 1 : Math.min(1, (now - circle.start) / circle.duration);
    const travel = circleTravel(phase);
    const destination = circleDestination(circle, now);
    circle.renderX = circle.startX + (destination.x - circle.startX) * travel;
    circle.renderY = circle.startY + (destination.y - circle.startY) * travel;
    // The long easing tail can spend several frames below a visible pixel.
    if (circle.mark) {
      circle.landed = Math.hypot(destination.x - circle.renderX, destination.y - circle.renderY) <= .5;
      if (mobilePaint && circle.landed) {
        circle.renderX = destination.x;
        circle.renderY = destination.y;
      }
    }
  }
  // Once blobs stick, share the newest arrival's timer across the whole group.
  for (let i = 0; !painting && liquid > 0.5 && !ballOptions.countLimited && i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const a = circles[i];
      const b = circles[j];
      if (a.retireAt !== undefined || b.retireAt !== undefined) continue;
      if (a.group === b.group) continue;
      const distance = Math.hypot(a.renderX - b.renderX, a.renderY - b.renderY);
      // The field forms a bridge just before the circular contours touch.
      if (distance > (shrinkingRadius(a, now) + shrinkingRadius(b, now)) * 1.2) continue;
      const previous = b.group;
      a.group.shrinkAt = Math.max(a.group.shrinkAt, previous.shrinkAt);
      for (const member of circles) {
        if (member.group === previous) member.group = a.group;
      }
    }
  }
  const { particles, noiseMask } = ballOptions;
  const theme = darkTheme ? 'dark' : 'light';
  const opacity = noiseMask ? 100 : noiseOpacity(particles ? 'pebbleOpacity' : 'grainOpacity', theme);
  const baseBallOpacity = ballOptions.overlay ? settings.overlayOpacity : settings.circleOpacity;
  const ballOpacity = painting?.showingHelp ? .1
    : noiseMask ? baseBallOpacity * settings.maskOpacityBoost
    : !darkTheme && ballOptions.overlay ? settings.lightOverlapOpacity : baseBallOpacity;
  const density = noiseDensity() / 100;
  const separateLayer = noiseMask || (particles && opacity > 0 && density > 0);
  if (!separateLayer || density === 0) noiseLayerState = undefined;
  if (noiseMask && density === 0) return;
  const grainAmount = particles || noiseMask || density === 0 ? 0 : opacity;
  for (const circle of circles) {
    if (!circle.shapeMotion) {
      circle.renderRadius = shrinkingRadius(circle, now);
      continue;
    }
    // Scale distances and radii together without moving the scored marks.
    const scale = motion.matches ? 1 : circle.shapeMotion.scaleAt(now);
    circle.renderRadius = circle.radius * scale;
    circle.renderX = circle.pivot.x + (circle.renderX - circle.pivot.x) * scale;
    circle.renderY = circle.pivot.y + (circle.renderY - circle.pivot.y) * scale;
    if (scale === 1 && circle.retireAt === undefined) circle.shapeMotion = undefined;
  }
  let particleBounds;
  let finishLayer;
  if (separateLayer) {
    particleBounds = prepareParticleLayer(liquid);
    if (!particleBounds) return;
    finishLayer = (composite) => drawParticleLayer(composite, particleBounds, liquid, noiseMask, opacity / 100, density);
  }
  const target = separateLayer ? particleContext : ctx;
  if (liquid === 0) {
    target.save();
    target.globalCompositeOperation = 'source-over';
    for (const circle of circles) {
      const radius = circle.renderRadius;
      target.fillStyle = `rgba(${circle.color}, ${ballOpacity})`;
      target.beginPath();
      target.arc(circle.renderX, circle.renderY, radius, 0, Math.PI * 2);
      target.fill();
      if (!grainAmount) continue;
      target.save();
      target.clip();
      target.fillStyle = grainTile(circle, false, grainAmount, density);
      target.fillRect(circle.renderX - radius, circle.renderY - radius, radius * 2, radius * 2);
      target.restore();
    }
    target.restore();
    finishLayer?.('source-over');
    return;
  }
  // Each connected group gets its own traveling wave. Keep the profile stable
  // throughout a transition, rather than adding frame-to-frame random noise.
  for (const circle of circles) {
    // Both renderers use the same area-preserving stretch during flight.
    const age = Math.max(0, now - circle.start);
    const phase = motion.matches ? 1 : Math.min(1, age / circle.duration);
    if (circle.mark) {
      const strength = circle.landed || circle.mark.starter ? 0 : painting.tuning.bounce / 100 * (1 - phase) ** 1.5;
      circle.renderWobble = strength * Math.cos(age * painting.tuning.speed / 105);
      circle.renderRotation = strength ? Math.atan2(circle.y - circle.startY, circle.x - circle.startX) : 0;
    } else {
      circle.renderWobble = Math.sin(age / 150 + circle.wobblePhase) * .035 * (1 - phase) * liquid;
      circle.renderRotation = circle.renderWobble ? circle.wobblePhase + age / 1100 : 0;
    }
    const profile = circle.group.rippleProfile ||= rippleProfile();
    circle.rippleScale = profile.strength * liquidRipple(now, profile.duration);
    circle.ripplePhase = circle.wobblePhase + profile.phase - rippleTime * Math.PI * 6 * profile.speed * profile.direction;
  }
  const composite = ballOptions.overlay ? 'source-over' : darkTheme ? 'screen' : 'multiply';
  if (mobileRendering.matches) {
    prepareMobileMetaballs();
    if (mobileMetaballs?.draw(target, circles, {
      width, height, now, liquid, ripple, rippleTime, motion: motion.matches, settings,
      grainFrame: 0, grainAmount, grainDensity: density, perBallGrain: true,
      opacity: ballOpacity, painting: !!mobilePaint,
      composite: separateLayer ? 'source-over' : composite,
    })) {
      finishLayer?.(composite);
      return;
    }
  }
  // Cache the geometry separately from the grain refresh. Settled balls do not
  // need their per-pixel field rebuilt on every animation frame.
  const scale = mobileRendering.matches ? 0.4 : 0.5;
  const w = Math.ceil(width * scale);
  const h = Math.ceil(height * scale);
  if (blobCanvas.width !== w || blobCanvas.height !== h || !blobBuffers) {
    blobCanvas.width = w;
    blobCanvas.height = h;
    blobBuffers = Array.from({ length: 6 }, () => new Float32Array(w * h));
    blobNoiseOwners = new Uint16Array(w * h * 2);
    blobPixels = blobCtx.createImageData(w, h);
    blobGeometryKey = '';
  }
  const [field, reds, greens, blues, strongest, nextStrongest] = blobBuffers;
  const geometry = [w, h, scale, liquid, ripple, ripple > 0 ? rippleTime : 0, ballOptions.overlay];
  for (const circle of circles) {
    circle.rgb ??= circle.color.split(',').map(Number);
    geometry.push(circle.renderX, circle.renderY, circle.renderRadius, circle.renderWobble,
      circle.renderRotation, ripple > 0 ? circle.ripplePhase : 0, circle.rippleScale, circle.color);
  }
  const geometryKey = geometry.join('|');
  const geometryChanged = geometryKey !== blobGeometryKey;
  if (geometryChanged) {
    blobBuffers.forEach((buffer) => buffer.fill(0));
    for (const [owner, circle] of circles.entries()) {
      const x = circle.renderX;
      const y = circle.renderY;
      const wobble = circle.renderWobble;
      const [red, green, blue] = circle.rgb;
      const cx = x * scale;
      const cy = y * scale;
      const radius = circle.renderRadius * scale;
      const reach = radius * 2.1;
      const rotation = circle.renderRotation;
      const cos = Math.cos(rotation);
      const sin = Math.sin(rotation);
      const wavePhase = circle.ripplePhase;
      const waveSin = Math.sin(wavePhase);
      const waveCos = Math.cos(wavePhase);
      const waveAmplitude = ripple * settings.liquidRippleAmplitude * circle.rippleScale * scale;
      const supportSquared = (radius * 2 + waveAmplitude) ** 2;
      const inverseSupport = 1 / (4 * radius * radius);
      for (let py = Math.max(0, Math.floor(cy - reach)); py < Math.min(h, cy + reach); py++) {
        for (let px = Math.max(0, Math.floor(cx - reach)); px < Math.min(w, cx + reach); px++) {
          const dx = px + 0.5 - cx;
          const dy = py + 0.5 - cy;
          const u = wobble ? (dx * cos + dy * sin) / (1 + wobble) : dx;
          const v = wobble ? (-dx * sin + dy * cos) * (1 + wobble) : dy;
          let squaredDistance = u * u + v * v;
          if (squaredDistance >= supportSquared) continue;
          if (ripple > 0) {
            // The same seven-lobed traveling wave, using angle identities to
            // avoid atan2 + sin for every pixel in every circle on phones.
            const distance = Math.sqrt(squaredDistance);
            if (distance > 0) {
              const nx = u / distance;
              const ny = v / distance;
              const nx2 = nx * nx;
              const ny2 = ny * ny;
              const sin7 = ny * (7 - 56 * ny2 + 112 * ny2 * ny2 - 64 * ny2 * ny2 * ny2);
              const cos7 = nx * (64 * nx2 * nx2 * nx2 - 112 * nx2 * nx2 + 56 * nx2 - 7);
              const offset = (sin7 * waveCos + cos7 * waveSin) * waveAmplitude;
              squaredDistance = Math.max(0, distance - offset) ** 2;
            }
          }
          const normalized = squaredDistance * inverseSupport;
          if (normalized >= 1) continue;
          // Compact smooth field: the isolated contour is exactly one radius.
          const contribution = (1 - normalized) ** 3;
          const index = py * w + px;
          field[index] += contribution;
          // This compact field reaches zero smoothly at its support boundary.
          // Unlike a truncated distance field, it cannot leave notches where
          // one circle's influence ends along another circle's outline.
          if (contribution > strongest[index]) {
            nextStrongest[index] = strongest[index];
            blobNoiseOwners[index * 2 + 1] = blobNoiseOwners[index * 2];
            strongest[index] = contribution;
            blobNoiseOwners[index * 2] = owner;
          } else if (contribution > nextStrongest[index]) {
            nextStrongest[index] = contribution;
            blobNoiseOwners[index * 2 + 1] = owner;
          }
          reds[index] += red * contribution;
          greens[index] += green * contribution;
          blues[index] += blue * contribution;
        }
      }
    }
    blobGeometryKey = geometryKey;
  }
  const pixels = blobPixels;
  const threshold = 0.75 ** 3;
  const noiseFrames = grainAmount ? circles.map((circle) => circle.noiseFrame) : null;
  const grainKey = noiseFrames ? `${ballOpacity}|${grainAmount}|${density}|${noiseFrames.join('|')}` : String(ballOpacity);
  if (geometryChanged || grainKey !== blobGrainKey) {
    pixels.data.fill(0);
    for (let i = 0; i < field.length; i++) {
      const value = field[i];
      // Move the contour from the hard circle union to the summed liquid field.
      // Only the boundary moves; interior opacity is never crossfaded.
      const surface = liquid === 1 ? value : strongest[i] + (value - strongest[i]) * liquid;
      const edge = Math.max(0, Math.min(1, (surface - threshold + 0.014) / 0.028));
      if (!edge) continue;
      const index = i * 4;
      let grain = 0;
      if (noiseFrames) {
        const frame = noiseFrames[blobNoiseOwners[i * 2]];
        grain = liquidGrain(i, frame, density);
        // Feather between independent clocks where both fields contribute.
        const blend = Math.max(0, nextStrongest[i] / strongest[i] - .5);
        if (blend > 0) {
          const other = noiseFrames[blobNoiseOwners[i * 2 + 1]];
          const next = liquidGrain(i, other, density);
          grain += (next - grain) * blend;
        }
        grain *= grainAmount / 2;
      }
      pixels.data[index] = reds[i] / value + grain;
      pixels.data[index + 1] = greens[i] / value + grain;
      pixels.data[index + 2] = blues[i] / value + grain;
      pixels.data[index + 3] = 255 * ballOpacity * edge * edge * (3 - 2 * edge);
    }
    blobCtx.putImageData(pixels, 0, 0);
    blobGrainKey = grainKey;
  }
  target.save();
  target.globalCompositeOperation = separateLayer ? 'source-over' : composite;
  target.drawImage(blobCanvas, 0, 0, w / scale, h / scale);
  target.restore();
  finishLayer?.(composite);
}

function draw(now) {
  const dt = Math.min(now - (previousTime ?? now - 16), 50);
  previousTime = now;
  ctx.clearRect(0, 0, width, height);
  // Paint the paper into the canvas so multiply blends against it as well as the marks.
  gridCtx.fillStyle = paperColor;
  gridCtx.fillRect(0, 0, width, height);
  gridCtx.lineWidth = 0.8;
  for (const bucket of crossBuckets) bucket.length = 0;
  for (const cross of crosses) {
    updateHighlight(cross, dt);
    // A shared spatial wave drifts through independent local rhythms.
    const wave = motion.matches ? 0
      : 0.65 * Math.sin(now / 2200 - cross.x / 180 - cross.y / 260)
        + 0.35 * Math.sin(now / cross.period + cross.phase);
    const waveLevel = (wave + 1) / 2;
    // Widen the invisible portion of the wave, then ease up into the ink.
    const visibility = Math.max(0, (waveLevel - settings.crossDimThreshold) / (1 - settings.crossDimThreshold));
    const opacity = motion.matches ? settings.crossOpacity
      : settings.crossOpacityMin + (settings.crossOpacityMax - settings.crossOpacityMin)
        * visibility * visibility * (3 - 2 * visibility);
    const tint = Math.min(1, cross.highlight / settings.hoverOpacityBoost);
    const alpha = Math.round(Math.min(1, opacity + cross.highlight) * 32);
    if (alpha > 0) crossBuckets[Math.round(tint * 8) * 33 + alpha].push(cross);
  }
  // Batch matching ink shades into paths instead of issuing one stroke per +.
  for (let index = 0; index < crossBuckets.length; index++) {
    const bucket = crossBuckets[index];
    if (!bucket.length) continue;
    gridCtx.strokeStyle = crossStyles[index];
    gridCtx.beginPath();
    for (const cross of bucket) {
      gridCtx.moveTo(cross.x - settings.crossRadius, cross.y);
      gridCtx.lineTo(cross.x + settings.crossRadius, cross.y);
      gridCtx.moveTo(cross.x, cross.y - settings.crossRadius);
      gridCtx.lineTo(cross.x, cross.y + settings.crossRadius);
    }
    gridCtx.stroke();
  }

  for (const dot of dots) {
    updateHighlight(dot, dt, settings.dotHoverRadius);
    if (dot.highlight < 0.002) continue;
    gridCtx.fillStyle = `rgba(${settings.hoverInk.join(',')}, ${dot.highlight})`;
    gridCtx.beginPath();
    gridCtx.arc(dot.x, dot.y, settings.dotRadius, 0, Math.PI * 2);
    gridCtx.fill();
  }

  for (const accent of accents) {
    if (!motion.matches && now > accent.start + settings.duration) {
      accent.start = now + 4000 + Math.random() * 16000;
    }
    if (!motion.matches && now >= accent.start && accent.lastSpin !== accent.start) {
      const choices = settings.accentColors.filter((color) => color !== accent.color);
      accent.color = choices[Math.floor(Math.random() * choices.length)];
      accent.lastSpin = accent.start;
    }
    const phase = motion.matches ? 0 : Math.max(0, Math.min(1, (now - accent.start) / settings.duration));
    // Quintic easing gives the full turn a quiet lead-in and finish,
    // with a fast sweep through the middle.
    const eased = phase < 0.5
      ? 16 * phase ** 5
      : 1 - (-2 * phase + 2) ** 5 / 2;
    const turn = eased * Math.PI * 2;
    const growth = Math.sin(Math.PI * phase) ** 2;
    const radius = settings.accentRadius * (1 + (settings.accentSpinScale - 1) * growth);
    gridCtx.lineWidth = 1;
    const accentInk = darkTheme && accent.color === '40, 39, 36' ? '230, 223, 210' : accent.color;
    gridCtx.strokeStyle = `rgba(${accentInk}, ${settings.accentOpacity})`;
    gridCtx.beginPath();
    line(accent.x, accent.y, Math.PI / 4 + turn, radius);
    line(accent.x, accent.y, -Math.PI / 4 + turn, radius);
    gridCtx.stroke();
  }
  const help = painting?.layoutHelp();
  drawTextWash(gridCtx, paperColor, width, height, canvasTop(), darkTheme, help);
  if (help) painting.drawHelp();
  drawCircles(now);
  const persistent = !painting && ballOptions.countLimited && circles.length > 0;
  const moving = persistent && !motion.matches && (now < liquidTransition.start + settings.liquidRippleDelay + settings.liquidRippleDuration * 1.1 ||
    circles.some(c => c.snapTransition || c.retireAt !== undefined || now - c.start < c.duration * .9));
  updateContrastInk(persistent, moving, width, height, darkTheme);
  painting?.drawPulse(now);
  updateSizePreview(now);
  if (!motion.matches && !document.hidden) frame = requestAnimationFrame(draw);
}

function restart() {
  cancelAnimationFrame(frame);
  previousTime = undefined;
  draw(performance.now());
}

function alignIdentity() {
  const identity = document.querySelector('.identity');
  if (!identity) return;
  const mobileHeader = document.querySelector('.mobile-header');
  const mobileLayout = matchMedia('(max-width: 800px), (pointer: coarse)').matches;
  // Let CSS anchor mobile navigation before the canvas initializes.
  if (mobileLayout) document.documentElement.style.removeProperty('--nav-right');
  if (mobileHeader && !mobileHeader.hidden && document.querySelector('main').dataset.view !== 'home') return;
  identity.style.removeProperty('--grid-top');
  identity.style.removeProperty('--grid-right');
  const bounds = identity.getBoundingClientRect();
  const scrollOffset = getComputedStyle(identity).position === 'fixed' ? 0 : window.scrollY;
  const snap = (value, origin) => origin + Math.round((value - origin) / settings.spacing) * settings.spacing;
  const mobile = window.matchMedia('(max-width: 600px)').matches;
  const gridCenterY = height / 2 + (stickyGridTest ? canvas.getBoundingClientRect().top : 0);
  const requestedTop = bounds.top + scrollOffset - settings.spacing * (mobile ? 1 : 2);
  const gridTop = mobile
    ? gridCenterY + Math.ceil((requestedTop - gridCenterY) / settings.spacing) * settings.spacing
    : snap(requestedTop, gridCenterY);
  const homeOffset = window.matchMedia('(max-width: 800px)').matches &&
    document.querySelector('main').dataset.view === 'home' ? settings.spacing : 0;
  identity.style.setProperty('--grid-top', `${gridTop + homeOffset}px`);
  const rightInset = mobileLayout
    ? parseFloat(getComputedStyle(mobileHeader).paddingRight) || 16
    : Math.max(24, width - snap(bounds.right, width / 2));
  identity.style.setProperty('--grid-right', `${rightInset}px`);
  if (!mobileLayout) document.documentElement.style.setProperty('--nav-right', identity.style.getPropertyValue('--grid-right'));
  // Text baselines, rather than font-specific glyph boxes, follow the + rows.
  let previousBaseline;
  for (const line of identity.querySelectorAll('h3, p')) {
    line.style.transform = '';
    const marker = document.createElement('span');
    marker.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    marker.setAttribute('aria-hidden', 'true');
    line.append(marker);
    const baseline = marker.getBoundingClientRect().top + scrollOffset;
    marker.remove();
    const target = previousBaseline === undefined ? snap(baseline, gridCenterY) : previousBaseline + settings.spacing;
    line.style.transform = `translateY(${target - baseline}px)`;
    previousBaseline = target;
  }
  if (mobileLayout && document.querySelector('main').dataset.view === 'home') {
    // Keep the text block equally separated from the controls on either side.
    const textTop = identity.querySelector('h3').getBoundingClientRect().top;
    const toggleBottom = mobileHeader.getBoundingClientRect().bottom ||
      (parseFloat(getComputedStyle(mobileHeader).paddingTop) || 0) + 44;
    const currentTop = parseFloat(identity.style.getPropertyValue('--grid-top'));
    identity.style.setProperty('--grid-top', `${currentTop + toggleBottom + 8 - textTop}px`);
  }
  const nameBounds = identity.querySelector('h3').getBoundingClientRect();
  document.documentElement.style.setProperty('--project-back-top',
    `${nameBounds.top + scrollOffset + nameBounds.height / 2 - 22}px`);
}

function resize() {
  const bounds = canvas.getBoundingClientRect();
  const nextWidth = document.documentElement.clientWidth || window.innerWidth;
  const nextHeight = bounds.height;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  // Collapsing Safari's controls changes the visible height without changing
  // our large-viewport canvas. Keep the animation and grid stable in that case.
  if (!nextWidth || !nextHeight) return;
  if (width === nextWidth && height === nextHeight &&
      canvas.width === Math.round(width * ratio) && canvas.height === Math.round(height * ratio)) return;
  width = nextWidth;
  height = nextHeight;
  canvas.style.width = `${width}px`;
  alignIdentity();
  if (!painting && ballOptions.snap) retargetCircles(performance.now());
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  accents = [];
  crosses = [];
  dots = [];
  const now = performance.now();
  // Keep the pattern centered but extend beyond every edge, like an infinite sheet.
  const halfCols = Math.ceil(width / 2 / settings.spacing) + 1;
  const halfRows = Math.ceil(height / 2 / settings.spacing) + 1;
  for (let row = -halfRows; row <= halfRows; row++) {
    for (let col = -halfCols; col <= halfCols; col++) {
      const x = width / 2 + col * settings.spacing;
      const y = height / 2 + row * settings.spacing;
      dots.push({ x: x + settings.spacing / 2, y: y + settings.spacing / 2 });
      if (row % settings.accentEvery === 0 && col % settings.accentEvery === 0) {
        accents.push({
          x, y,
          color: settings.accentColors[Math.floor(Math.random() * settings.accentColors.length)],
          start: now + Math.random() * 20000,
        });
      } else {
        crosses.push({ x, y, period: 1200 + Math.random() * 2000, phase: Math.random() * Math.PI * 2 });
      }
    }
  }
  restart();
}

window.addEventListener('resize', () => {
  const nextWidth = document.documentElement.clientWidth || window.innerWidth;
  if (width && nextWidth !== width) cancelHold();
  resize();
});
// Safari can update CSS viewport units after the window resize event. Observe
// the actual canvas box so its backing bitmap never remains at the old ratio.
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(canvas);
window.visualViewport?.addEventListener('resize', resize);
window.addEventListener('pageshow', resize);
let touchStart;
let touchDragged = false;
function canCreateBall(target) {
  if (painting || target.closest('.ball-control-unit, .play-panel, .metaball-painting')) return false;
  const control = target.closest('a, button, input, textarea, select, [role="button"]');
  return !control || (!control.disabled && !control.matches('.ball-control') && control.matches('.theme-switch, .bottom-nav button, .home-link'));
}

function currentHeldRadius(now) {
  if (!heldPointer || !ballOptions.variableSize || !variableSizingAvailable()) return defaultRadius(width);
  return heldPointer.type === 'touch'
    ? contactRadius(width, height, heldPointer.contactHistory?.read(now))
    : sizedRadius(width, height, { elapsed: now - heldPointer.start });
}

function updateSizePreview(now) {
  if (painting) return;
  updateContactDiagnostics(now);
  const visible = heldPointer && ballOptions.variableSize && variableSizingAvailable() && !motion.matches;
  sizePreview.hidden = !visible;
  if (!visible) return;
  const point = placePoint(heldPointer.x, heldPointer.clientY === undefined ? heldPointer.y : heldPointer.clientY - canvasTop());
  showSizePreview(point, currentHeldRadius(now));
}

function showSizePreview(point, radius, preview = sizePreview) {
  const diameter = radius * 2;
  Object.assign(preview.style, { left: `${point.x}px`, top: `${point.y + canvasTop()}px`, width: `${diameter}px`, height: `${diameter}px` });
}

let pointerContact;
function trackContact(held, sample, nativeTouch = true) {
  const diameter = touchDiameter(sample);
  if (diameter === undefined || (!nativeTouch && held.nativeTouchGeometry)) return;
  if (nativeTouch) held.nativeTouchGeometry = true;
  held.contactHistory ||= new TouchSizeHistory();
  held.contactHistory.record(diameter, performance.now());
}
function cancelHold() {
  heldPointer = undefined;
  releasedBall = undefined;
  sizePreview.hidden = true;
}
function canvasTop() { return stickyGridTest ? canvas.getBoundingClientRect().top : 0; }
function followPointer(event) {
  if (!event.isPrimary) return;
  if (event.target.closest('.play-panel')) { pointer.active = false; return; }
  pointer.x = event.clientX;
  pointer.y = event.clientY - canvasTop();
  pointer.active = true;
}
function releasePointer() { pointer.active = false; }
let committedTouch;
function recentTouchClick(event) {
  return committedTouch && performance.now() - committedTouch.time < 1000 &&
    Math.hypot(event.clientX - committedTouch.x, event.clientY - committedTouch.y) < 24;
}
// Mouse/pen and touch have separate owners. Safari's Touch objects supply the
// contact ellipse; compatibility mouse clicks must never place a second ball.
window.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary) return;
  if (event.pointerType === 'touch') {
    pointerContact = { width: event.width, height: event.height, x: event.clientX, y: event.clientY, time: performance.now() };
    if (heldPointer?.type === 'touch') trackContact(heldPointer, event, false);
    return;
  }
  if (recentTouchClick(event)) return;
  releasedBall = undefined;
  if (event.button === 0 && canCreateBall(event.target)) {
    heldPointer = { id: event.pointerId, type: event.pointerType, x: event.clientX,
      y: event.clientY - canvasTop(), start: performance.now() };
  }
  followPointer(event);
});
window.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch') {
    if (heldPointer?.type === 'touch') trackContact(heldPointer, event, false);
    return;
  }
  if (heldPointer?.id === event.pointerId && heldPointer.type !== 'touch') {
    heldPointer.x = event.clientX; heldPointer.y = event.clientY - canvasTop();
  }
  followPointer(event);
});
window.addEventListener('pointerup', (event) => {
  if (event.pointerType === 'touch') return;
  if (heldPointer?.id === event.pointerId && heldPointer.type !== 'touch') {
    releasedBall = { radius: currentHeldRadius(performance.now()), time: performance.now(), pointerId: event.pointerId };
    heldPointer = undefined; sizePreview.hidden = true;
  }
});
window.addEventListener('pointercancel', (event) => {
  if (event.pointerType !== 'touch') { cancelHold(); releasePointer(); }
});
const touchScene = (target) => document.querySelector('main').dataset.view === 'home' &&
  canCreateBall(target) && !target.closest('a, button, input, textarea, select, [role="button"], .identity-controls');
window.addEventListener('touchstart', (event) => {
  if (event.touches.length !== 1) { touchDragged = true; cancelHold(); return; }
  const touch = event.touches[0];
  touchStart = { x: touch.clientX, y: touch.clientY }; touchDragged = false;
  if (!touchScene(event.target)) return;
  heldPointer = { id: touch.identifier, type: 'touch', x: touch.clientX,
    y: touch.clientY - canvasTop(), clientY: touch.clientY, start: performance.now() };
  trackContact(heldPointer, touch);
  if (!heldPointer.nativeTouchGeometry && pointerContact && performance.now() - pointerContact.time < 100 &&
      Math.hypot(pointerContact.x - touch.clientX, pointerContact.y - touch.clientY) < 16) {
    trackContact(heldPointer, pointerContact, false);
  }
  pointer.x = heldPointer.x; pointer.y = heldPointer.y; pointer.active = true;
  if (ballOptions.variableSize && event.cancelable) event.preventDefault();
}, { passive: false, capture: true });
window.addEventListener('touchmove', (event) => {
  if (event.touches.length !== 1) { touchDragged = true; cancelHold(); return; }
  const touch = event.touches[0];
  if (touchStart && Math.hypot(touch.clientX - touchStart.x, touch.clientY - touchStart.y) > 12) {
    touchDragged = true; cancelHold();
  }
  if (heldPointer?.type === 'touch' && heldPointer.id === touch.identifier) {
    trackContact(heldPointer, touch);
    pointer.x = touch.clientX; pointer.y = touch.clientY - canvasTop();
    if (ballOptions.variableSize && event.cancelable) event.preventDefault();
  }
}, { passive: false, capture: true });
window.addEventListener('touchend', (event) => {
  const held = heldPointer;
  const touch = Array.from(event.changedTouches).find((touch) => touch.identifier === held?.id);
  if (held?.type === 'touch' && touch) {
    const radius = currentHeldRadius(performance.now());
    heldPointer = undefined; sizePreview.hidden = true;
    if (!touchDragged) {
      addCircle(held.x, held.clientY - canvasTop(), radius);
      spinAccent(touch.clientX, touch.clientY - canvasTop());
      committedTouch = { time: performance.now(), x: touch.clientX, y: touch.clientY };
      if (ballOptions.variableSize && event.cancelable) event.preventDefault();
    }
  } else if (touchDragged && event.changedTouches.length) {
    const ended = event.changedTouches[0];
    committedTouch = { time: performance.now(), x: ended.clientX, y: ended.clientY };
  }
  if (!event.touches.length) { touchStart = undefined; releasePointer(); }
}, { passive: false, capture: true });
window.addEventListener('touchcancel', () => { touchDragged = true; touchStart = undefined; cancelHold(); releasePointer(); }, { passive: true, capture: true });
document.documentElement.addEventListener('pointerleave', (event) => {
  if (heldPointer?.type !== 'touch') { releasePointer(); cancelHold(); }
});
window.addEventListener('blur', () => { releasePointer(); cancelHold(); });
window.addEventListener('contextmenu', (event) => {
  if (heldPointer && ballOptions.variableSize && canCreateBall(event.target)) event.preventDefault();
});
document.addEventListener('click', (event) => {
  // Safari can label a touch-generated click as mouse input or omit the type.
  // Match the handled gesture by time/location, without consuming the guard.
  if (recentTouchClick(event)) return;
  if (touchDragged && event.pointerType === 'touch') return;
  if (motion.matches) return;
  const control = event.target.closest('a, button, input, textarea, select, [role="button"]');
  if (!canCreateBall(event.target)) return;
  const bounds = control?.getBoundingClientRect();
  const x = event.detail === 0 && bounds ? bounds.left + bounds.width / 2 : event.clientX;
  const y = event.detail === 0 && bounds ? bounds.top + bounds.height / 2 : event.clientY;
  const recentRelease = releasedBall && performance.now() - releasedBall.time < 1000 &&
    (event.pointerId === undefined || event.pointerId === releasedBall.pointerId);
  addCircle(x, y - canvasTop(), recentRelease ? releasedBall.radius : defaultRadius(width));
  releasedBall = undefined;
  if (control) return;
  spinAccent(event.clientX, event.clientY - canvasTop());
});
motion.addEventListener('change', restart);
document.addEventListener('visibilitychange', () => { cancelHold(); releasePointer(); restart(); });
resize();
document.fonts.ready.then(alignIdentity);
document.addEventListener('portfolio-view-change', () => { cancelHold(); alignIdentity(); });
document.addEventListener('portfolio-typography-change', alignIdentity);
document.documentElement.dataset.holdToGrow = String(ballOptions.variableSize);
document.addEventListener('portfolio-ball-options-change', (event) => {
  const { keys } = event.detail;
  document.documentElement.dataset.holdToGrow = String(ballOptions.variableSize);
  cancelHold();
  if (!painting && keys.includes('snap')) retargetCircles(performance.now());
  if (keys.includes('overlay')) {
    const now = performance.now();
    liquidTransition = { from: liquidity(now), to: ballOptions.overlay ? 0 : 1, start: now };
    // Refresh once per group so separate blobs don't repeat the same jiggle.
    for (const group of new Set(circles.map((circle) => circle.group))) group.rippleProfile = rippleProfile();
    // Give the gloop time to finish before a timed group starts shrinking.
    for (const circle of circles) {
      circle.group.shrinkAt = Math.max(circle.group.shrinkAt,
        now + Math.max(settings.liquidTransitionDuration, settings.liquidRippleDelay + settings.liquidRippleDuration * 1.1) + settings.circleHold);
    }
  }
  if (keys.includes('countLimited') || keys.includes('ballLimit')) {
    const now = performance.now();
    if (ballOptions.countLimited) enforceBallLimit(now);
    else if (keys.includes('countLimited')) for (const circle of circles) {
      circle.group = { shrinkAt: Math.max(now, circle.start + settings.circleDuration) + settings.circleHold };
    }
  }
  restart();
});


// Temporary on-device readout: synthetic touch tests cannot reproduce every
// contact-geometry/gesture behavior of a physical iPhone.
function updateContactDiagnostics(now = performance.now(), force = false) {
  if (!contactDiagnostics || (!force && now - diagnosticTime < 90)) return;
  diagnosticTime = now;
  const visible = ballOptions.variableSize && document.querySelector('main').dataset.view === 'home';
  contactDiagnostics.hidden = !visible;
  if (!visible) return;
  const diameter = heldPointer?.contactHistory?.read(now);
  if (diameter !== undefined) contactReadings.used = `${diameter.toFixed(1)}px`;
  const last = circles.at(-1);
  const text = `touch size · temporary readings\nevent: ${contactReadings.event}\ntouch ellipse: ${contactReadings.touch}\npointer ellipse: ${contactReadings.pointer}\nused diameter: ${contactReadings.used}\npress: ${heldPointer ? 'active · radius ' + currentHeldRadius(now).toFixed(1) + 'px' : 'not active'}\nballs: ${circles.length} · last radius: ${last ? last.radius.toFixed(1) + 'px' : '—'}`;
  if (contactDiagnostics.textContent !== text) contactDiagnostics.textContent = text;
}
// Keep the diagnostic panel dormant while mobile sizing is disabled.
if (matchMedia(coarsePointerQuery).matches && variableSizingAvailable()) {
  contactDiagnostics = document.createElement('div');
  contactDiagnostics.className = 'contact-diagnostics';
  contactDiagnostics.setAttribute('aria-hidden', 'true');
  document.body.append(contactDiagnostics);
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    window.addEventListener(type, (event) => {
      contactReadings.event = event.type;
      if (event.touches) {
        const touch = event.touches[0] || event.changedTouches[0];
        if (touch) contactReadings.touch = `${Number(touch.radiusX * 2).toFixed(1)} × ${Number(touch.radiusY * 2).toFixed(1)}px`;
      } else if (event.pointerType === 'touch') contactReadings.pointer = `${Number(event.width).toFixed(1)} × ${Number(event.height).toFixed(1)}px`;
      queueMicrotask(() => updateContactDiagnostics(performance.now(), true));
    }, { passive: true, capture: true });
  }
  updateContactDiagnostics(performance.now(), true);
}
