const defaultBallOptions = {
  variableSize: false, countLimited: false, ballLimit: 9, overlay: false, snap: false, particles: false,
  noiseAnimated: true, noiseMask: false, grainOpacity: null, pebbleOpacity: null, noiseFPS: null, noiseDensity: 30,
};
export const ballOptions = { ...defaultBallOptions };
// Scene overrides shadow live settings without touching the saved controls.
export const renderOptions = Object.create(ballOptions);
const numberRanges = {
  ballLimit: [1, 20], grainOpacity: [0, 100], pebbleOpacity: [0, 100], noiseFPS: [2, 16], noiseDensity: [0, 100],
};

function normalizeOption(key, value) {
  const range = numberRanges[key];
  if (range && Number.isFinite(value)) return Math.min(range[1], Math.max(range[0], Math.round(value)));
  if (!range && typeof value === 'boolean') return value;
}

try {
  const saved = JSON.parse(sessionStorage.getItem('portfolio-ball-options'));
  for (const key of Object.keys(ballOptions)) {
    ballOptions[key] = normalizeOption(key, key === 'noiseDensity' ? saved?.noiseDensity ?? saved?.maskDensity : saved?.[key]) ?? ballOptions[key];
  }
  if (saved?.particles === undefined && saved?.noiseTexture === 'pebble') ballOptions.particles = true;
} catch {}

export function setBallOption(key, value) {
  if (!Object.hasOwn(ballOptions, key)) return;
  value = normalizeOption(key, value);
  if (value === undefined || value === ballOptions[key]) return;
  const previous = ballOptions[key];
  ballOptions[key] = value;
  saveBallOptions();
  document.dispatchEvent(new CustomEvent('portfolio-ball-options-change', { detail: { keys: [key], key, previous } }));
}

function saveBallOptions() {
  try { sessionStorage.setItem('portfolio-ball-options', JSON.stringify(ballOptions)); } catch {}
}

function changedBallOptions() {
  return Object.keys(defaultBallOptions).filter((key) => ballOptions[key] !== defaultBallOptions[key]);
}

export function hasCustomNoiseParameters() {
  return ['grainOpacity', 'pebbleOpacity', 'noiseFPS', 'noiseDensity']
    .some((key) => ballOptions[key] !== defaultBallOptions[key]);
}

export function resetBallOptions() {
  const keys = changedBallOptions();
  if (!keys.length) return;
  Object.assign(ballOptions, defaultBallOptions);
  saveBallOptions();
  document.dispatchEvent(new CustomEvent('portfolio-ball-options-change', { detail: { keys } }));
}

// Existing texture strengths are shared across themes. Keep the defaults explicit
// so a theme-specific tuning pass can use the same percentage conversion.
const noiseDefaults = {
  light: { grainOpacity: [25, 20], pebbleOpacity: [35, 19] },
  dark: { grainOpacity: [25, 20], pebbleOpacity: [35, 19] },
};

function noiseDefault(key, theme) {
  return noiseDefaults[theme][key][Number(renderOptions.overlay)];
}

export function noiseOpacity(key, theme) {
  const value = ballOptions[key];
  if (value === null) return noiseDefault(key, theme);
  if (value === 0 || value === 100) return value;
  return Math.min(99, value * noiseDefault(key, theme) / noiseDefault(key, 'light'));
}

export function setNoiseOpacity(key, theme, value) {
  const displayed = Math.min(100, Math.max(0, Math.round(value)));
  const base = displayed === 0 || displayed === 100 ? displayed
    : Math.min(99, Math.max(1, displayed * noiseDefault(key, 'light') / noiseDefault(key, theme)));
  setBallOption(key, base);
}

export function noiseRefreshRate() {
  return ballOptions.noiseFPS ?? 6;
}

export function noiseDensity() {
  return ballOptions.noiseMask ? ballOptions.noiseDensity : defaultBallOptions.noiseDensity;
}

export function defaultRadius(width) {
  return Math.min(110, Math.max(55, width * 0.2));
}

export const coarsePointerQuery = '(pointer: coarse)';

export function variableSizingAvailable() {
  // Mobile contact-area sizing is paused until the physical-device issues are resolved.
  return !matchMedia(coarsePointerQuery).matches;
}

export function sizedRadius(width, height, { elapsed = 0, minimum = defaultRadius(width) * 0.6, duration = 2000 } = {}) {
  const maximum = Math.max(minimum, Math.min(260, Math.min(width, height) * 0.42));
  const amount = Math.min(1, Math.max(0, elapsed / duration));
  return minimum + (maximum - minimum) * amount;
}

// Contact size is an estimated ellipse, not measured force. Ignore the 1×1
// placeholder returned by devices that do not expose useful contact geometry.
export function touchDiameter(sample) {
  const width = sample.radiusX !== undefined ? sample.radiusX * 2 : sample.width;
  const height = sample.radiusY !== undefined ? sample.radiusY * 2 : sample.height;
  return Number.isFinite(width) && Number.isFinite(height) && width > 1 && height > 1
    ? Math.sqrt(width * height) : undefined;
}

export function contactRadius(width, height, diameter) {
  if (!Number.isFinite(diameter) || diameter <= 1) return defaultRadius(width);
  const minimum = 8;
  const maximum = Math.max(minimum, Math.min(150, Math.min(width, height) * .3));
  const amount = Math.min(1, Math.max(0, (diameter - 8) / 56));
  return minimum + (maximum - minimum) * amount ** 1.7;
}

export class TouchSizeHistory {
  constructor() { this.samples = []; }
  record(diameter, time) {
    if (!Number.isFinite(diameter) || diameter <= 1) return;
    const previous = this.samples.at(-1);
    if (previous?.diameter !== diameter) this.samples.push({ diameter, time });
    // Retain the sample immediately before the release guard as well as all
    // newer changes. A stationary contact does not need repeated events.
    while (this.samples.length > 1 && this.samples[1].time < time - 150) this.samples.shift();
  }
  read(now) {
    const cutoff = now - 50;
    for (let i = this.samples.length - 1; i >= 0; i--) {
      if (this.samples[i].time <= cutoff) return this.samples[i].diameter;
    }
    // A quick tap still uses its first real contact rather than a large fallback.
    return this.samples[0]?.diameter;
  }
}

export function snapPoint(x, y, width, height, spacing = 24) {
  return {
    x: width / 2 + Math.round((x - width / 2) / spacing) * spacing,
    y: height / 2 + Math.round((y - height / 2) / spacing) * spacing,
  };
}
