export const ballOptions = { variableSize: false, countLimited: false, ballLimit: 9, overlay: false, snap: false, particles: false };
try {
  const saved = JSON.parse(sessionStorage.getItem('portfolio-ball-options'));
  for (const key of Object.keys(ballOptions)) {
    if (key === 'ballLimit') {
      if (Number.isFinite(saved?.ballLimit)) ballOptions.ballLimit = Math.min(20, Math.max(1, Math.round(saved.ballLimit)));
    } else if (typeof saved?.[key] === 'boolean') ballOptions[key] = saved[key];
  }
} catch {}

export function setBallOption(key, value) {
  if (!(key in ballOptions)) return;
  if (key === 'ballLimit') {
    if (!Number.isFinite(value)) return;
    value = Math.min(20, Math.max(1, Math.round(value)));
  } else if (typeof value !== 'boolean') return;
  const previous = ballOptions[key];
  ballOptions[key] = value;
  try { sessionStorage.setItem('portfolio-ball-options', JSON.stringify(ballOptions)); } catch {}
  document.dispatchEvent(new CustomEvent('portfolio-ball-options-change', { detail: { key, previous } }));
}

export function defaultRadius(width) {
  return Math.min(110, Math.max(55, width * 0.2));
}

export function variableSizingAvailable() {
  // Mobile contact-area sizing is paused until the physical-device issues are resolved.
  return !matchMedia('(max-width: 800px), (pointer: coarse)').matches;
}

export function sizedRadius(width, height, { elapsed = 0 } = {}) {
  const minimum = defaultRadius(width) * 0.6;
  const maximum = Math.max(minimum, Math.min(260, Math.min(width, height) * 0.42));
  const amount = Math.min(1, Math.max(0, elapsed / 2000));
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
