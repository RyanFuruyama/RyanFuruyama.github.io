import { sizedRadius } from './ball-settings.js?v=28';

export const BOARD_SIZE = 640;
export const FIELD_THRESHOLD = .421875;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// Fraction of the pulse's extra reach. Reserve the full wash for near-perfect matches.
export function pulseStrength(percent) {
  return ['A', 'A+'].includes(gradeFor(percent)) ? Math.min(percent / 99, 1) ** 5.5 : 0;
}

export function gradeFor(percent) {
  if (percent >= 98) return 'A+';
  if (percent >= 93) return 'A';
  if (percent >= 90) return 'A−';
  if (percent >= 87) return 'B+';
  if (percent >= 83) return 'B';
  if (percent >= 80) return 'B−';
  if (percent >= 77) return 'C+';
  if (percent >= 73) return 'C';
  if (percent >= 70) return 'C−';
  if (percent >= 60) return 'D';
  return 'F';
}

// The same compact-support field and threshold used by the homepage metaballs.
// A single ball has an exact visible radius of r, and nearby balls merge.
export function contribution(x, y, ball) {
  if (ball.r <= 0) return 0;
  const distance = ((x - ball.x) ** 2 + (y - ball.y) ** 2) / (4 * ball.r * ball.r);
  if (distance >= 1) return 0;
  const weight = 1 - distance;
  return weight * weight * weight;
}
export function fieldAt(x, y, balls) {
  let field = 0;
  for (const ball of balls) field += contribution(x, y, ball);
  return field;
}
// Use the shared hold curve with a finer starting point and a slower ramp.
const defaultSizing = { minimum: 20, duration: 3600 };
const mobileSizing = { minimum: 54, duration: 2300 };
export function radiusAt(elapsed, { minimum, duration } = defaultSizing) {
  return sizedRadius(BOARD_SIZE, BOARD_SIZE, { elapsed, minimum, duration });
}

export const difficulties = { easy: [1, 1], medium: [2, 3], hard: [4, 6] };

export function precisionTarget(difficulty, random = Math.random, mobile = false) {
  const [low, high] = difficulties[difficulty];
  const count = low + Math.floor(random() * (high - low + 1));
  if (count === 1) {
    const r = mobile ? 155 + random() * 95 : 70 + random() * 180;
    const margin = r + 24;
    const center = () => margin + random() * (BOARD_SIZE - 2 * margin);
    return { balls: [{ x: center(), y: center(), r }] };
  }

  // Grow one connected cluster. Each new lobe overlaps a neighbor, but
  // leave enough of it exposed for the player to infer its size.
  const largeCluster = count >= 4;
  const balls = [{ x: 0, y: 0, r: largeCluster ? 166 + random() * 24 : 100 }];
  // Fan out around a common center so long chains never shrink touch targets.
  if (mobile || largeCluster) {
    const rotation = random() * Math.PI * 2;
    const step = largeCluster ? 1.05 + random() * (2 * Math.PI / (count - 1) - 1.05)
      : Math.PI / 3 + random() * .2;
    for (let i = 1; i < count; i++) {
      const angle = rotation + (i - 1) * step;
      const r = largeCluster ? 68 + random() * 32 : 86 + random() * 36;
      // Cap the outer reach so fitting a wide cluster never shrinks its
      // largest ball below a quarter of the board width in radius.
      const reach = (balls[0].r + r) * (.82 + random() * .12);
      const distance = largeCluster ? Math.min(reach, 294 - r) : reach;
      balls.push({ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, r });
    }
  }
  while (balls.length < count) {
    const r = 55 + random() * 80;
    for (let attempt = 0; ; attempt++) {
      const fallback = attempt >= 32;
      const parent = fallback ? balls.reduce((a, b) => a.x + a.r > b.x + b.r ? a : b)
        : balls[Math.floor(random() * balls.length)];
      const angle = fallback ? 0 : random() * Math.PI * 2;
      const distance = (parent.r + r) * (.82 + random() * .16);
      const x = parent.x + Math.cos(angle) * distance;
      const y = parent.y + Math.sin(angle) * distance;
      if (!fallback && balls.some(b => Math.hypot(b.x - x, b.y - y) < .78 * (b.r + r))) continue;
      balls.push({ x, y, r });
      break;
    }
  }
  const left = Math.min(...balls.map(b => b.x - b.r)), right = Math.max(...balls.map(b => b.x + b.r));
  const top = Math.min(...balls.map(b => b.y - b.r)), bottom = Math.max(...balls.map(b => b.y + b.r));
  const span = largeCluster ? 572 + random() * 12 : mobile ? 548 + random() * 36 : 440 + random() * 130;
  const scale = Math.min(
    span / Math.max(right - left, bottom - top),
    250 / Math.max(...balls.map(b => b.r)),
  );
  for (const ball of balls) {
    ball.x = BOARD_SIZE / 2 + (ball.x - (left + right) / 2) * scale;
    ball.y = BOARD_SIZE / 2 + (ball.y - (top + bottom) / 2) * scale;
    ball.r *= scale;
  }
  return { balls };
}

// Sample only the area each ball can influence. Reuse the field during a
// transition instead of testing every ball at every point on every frame.
const outlineField = new Float64Array((BOARD_SIZE / 4 + 1) ** 2);
export function fieldOutline(balls, scale = 1, moving = false) {
  if (!balls.length || scale <= 0) return '';
  // Disjoint fields are exact circles, even below the sampling resolution.
  if (balls.every((ball, i) => balls.every((other, j) => j >= i ||
    (ball.x - other.x) ** 2 + (ball.y - other.y) ** 2 >= (2 * scale * (ball.r + other.r)) ** 2))) {
    return balls.map(({ x, y, r }) => {
      const radius = r * scale;
      return `M${x - radius},${y}a${radius},${radius} 0 1 0 ${2 * radius},0a${radius},${radius} 0 1 0 ${-2 * radius},0Z`;
    }).join('');
  }
  const step = moving ? 8 : 4;
  const n = BOARD_SIZE / step;
  const stride = n + 1;
  outlineField.fill(-FIELD_THRESHOLD, 0, stride * stride);
  for (const ball of balls) {
    const reach = 2 * ball.r * scale;
    if (reach <= 0) continue;
    const inverse = 1 / (reach * reach);
    const left = Math.max(0, Math.ceil((ball.x - reach) / step));
    const right = Math.min(n, Math.floor((ball.x + reach) / step));
    const top = Math.max(0, Math.ceil((ball.y - reach) / step));
    const bottom = Math.min(n, Math.floor((ball.y + reach) / step));
    for (let j = top; j <= bottom; j++) {
      const dy2 = (j * step - ball.y) ** 2;
      for (let i = left; i <= right; i++) {
        const weight = 1 - ((i * step - ball.x) ** 2 + dy2) * inverse;
        if (weight > 0) outlineField[j * stride + i] += weight ** 3;
      }
    }
  }
  let path = '';
  for (let j = 1; j <= n; j++) {
    const y = j * step;
    let a = outlineField[(j - 1) * stride], d = outlineField[j * stride];
    for (let i = 1; i <= n; i++) {
      const x = i * step;
      const b = outlineField[(j - 1) * stride + i], c = outlineField[j * stride + i];
      if ((a >= 0 || b >= 0 || c >= 0 || d >= 0) && (a < 0 || b < 0 || c < 0 || d < 0)) {
        const hits = [];
        if ((a >= 0) !== (b >= 0)) hits.push([x - step + step * a / (a - b), y - step]);
        if ((b >= 0) !== (c >= 0)) hits.push([x, y - step + step * b / (b - c)]);
        if ((c >= 0) !== (d >= 0)) hits.push([x - step + step * d / (d - c), y]);
        if ((d >= 0) !== (a >= 0)) hits.push([x - step, y - step + step * a / (a - d)]);
        if (hits.length === 4 && (a + b + c + d >= 0) !== (a >= 0)) hits.push(hits.shift());
        for (let k = 0; k < hits.length; k++) {
          path += (k % 2 ? 'L' : 'M') + hits[k][0].toFixed(2) + ',' + hits[k][1].toFixed(2);
        }
      }
      a = b;
      d = c;
    }
  }
  return path;
}

function startingBalls(target, random) {
  return target.balls.map(ball => {
    const angle = random() * Math.PI * 2;
    const r = ball.r * (.48 + random() * .2);
    const offset = (ball.r - r) * (.45 + random() * .4);
    return { x: ball.x + offset * Math.cos(angle), y: ball.y + offset * Math.sin(angle), r, starter: true };
  });
}

export function targetContains(x, y, target) {
  return fieldAt(x, y, target.balls) >= FIELD_THRESHOLD;
}

export function precisionScore(ball, target) {
  const r = ball.r, R = target.r, d = Math.hypot(ball.x - target.x, ball.y - target.y);
  let intersection = 0;
  if (d >= r + R) intersection = 0;
  else if (d <= Math.abs(R - r)) intersection = Math.PI * Math.min(r, R) ** 2;
  else {
    const a = Math.acos(clamp((d * d + r * r - R * R) / (2 * d * r), -1, 1));
    const b = Math.acos(clamp((d * d + R * R - r * r) / (2 * d * R), -1, 1));
    intersection = r * r * a + R * R * b - .5 * Math.sqrt(Math.max(0, (-d + r + R) * (d + r - R) * (d - r + R) * (d + r + R)));
  }
  const union = Math.PI * (r * r + R * R) - intersection;
  return {
    percent: union ? clamp(intersection / union * 100, 0, 100) : 0,
    coverage: clamp(intersection / (Math.PI * R * R) * 100, 0, 100),
    spill: r ? clamp((1 - intersection / (Math.PI * r * r)) * 100, 0, 100) : 0,
    centerError: d, sizeError: r - R,
  };
}
export function scorePainting(balls, target, resolution = 220) {
  // Count the whole compact-support bounding box, including paint beyond the
  // visible board. Oversized/off-edge balls cannot hide their excess paint.
  let left = 0, top = 0, right = BOARD_SIZE, bottom = BOARD_SIZE;
  for (const ball of balls) {
    left = Math.min(left, ball.x - ball.r * 2); top = Math.min(top, ball.y - ball.r * 2);
    right = Math.max(right, ball.x + ball.r * 2); bottom = Math.max(bottom, ball.y + ball.r * 2);
  }
  const step = Math.max(right - left, bottom - top) / resolution;
  let targetArea = 0, paintArea = 0, intersection = 0;
  for (let y = top + step / 2; y < bottom; y += step) {
    for (let x = left + step / 2; x < right; x += step) {
      const targetPixel = targetContains(x, y, target);
      const painted = fieldAt(x, y, balls) >= FIELD_THRESHOLD;
      if (targetPixel) targetArea++;
      if (painted) paintArea++;
      if (targetPixel && painted) intersection++;
    }
  }
  const union = targetArea + paintArea - intersection;
  return {
    percent: union ? clamp(intersection / union * 100, 0, 100) : 0,
    coverage: targetArea ? intersection / targetArea * 100 : 0,
    spill: paintArea ? (paintArea - intersection) / paintArea * 100 : 0,
  };
}

export class PaintingGame {
  constructor(random = Math.random, mobile = false) {
    this.random = random;
    this.setMobile(mobile);
    this.mode = 'firsts';
    this.difficulty = 'medium';
    this.round = 1;
    this.reset(true);
  }
  setMobile(mobile) {
    this.mobile = mobile;
    this.sizing = { ...(mobile ? mobileSizing : defaultSizing) };
  }
  get limit() { return this.target.balls.length; }
  get paint() { return [...this.starters, ...this.balls]; }
  get canPaint() { return !this.result && this.balls.length < this.limit; }
  configure({ mode = this.mode, difficulty = this.difficulty } = {}) {
    if (!Object.hasOwn(difficulties, difficulty) || !['firsts', 'seconds'].includes(mode)) throw new Error('Unknown game setting');
    this.mode = mode;
    this.difficulty = difficulty;
    this.round = 1;
    this.reset(true);
  }
  reset(newTarget = false) {
    this.balls = [];
    this.active = null;
    this.result = null;
    this.previewScore = null;
    if (newTarget) {
      this.target = precisionTarget(this.difficulty, this.random, this.mobile);
      this.starters = this.mode === 'seconds' ? startingBalls(this.target, this.random) : [];
    }
  }
  begin(x, y, now) {
    if (!this.canPaint || this.active || x < 0 || y < 0 || x > BOARD_SIZE || y > BOARD_SIZE) return false;
    this.active = { x, y, r: radiusAt(0, this.sizing), started: now };
    return true;
  }
  grow(now) { if (this.active) this.active.r = radiusAt(now - this.active.started, this.sizing); }
  release(now) {
    if (!this.active) return false;
    this.grow(now); const { started, ...ball } = this.active;
    this.balls.push(ball); this.active = null;
    if (this.balls.length >= this.limit) this.finish();
    else this.previewScore = scorePainting(this.paint, this.target);
    return true;
  }
  cancel() { this.active = null; }
  undo() {
    this.cancel();
    if (!this.balls.length) return false;
    this.balls.pop(); this.result = null;
    this.previewScore = this.balls.length ? scorePainting(this.paint, this.target) : null;
    return true;
  }
  finish() {
    if (this.active || this.balls.length < this.limit) return null;
    this.result = this.mode === 'firsts' && this.limit === 1
      ? precisionScore(this.balls[0], this.target.balls[0])
      : scorePainting(this.paint, this.target);
    this.result.grade = gradeFor(this.result.percent);
    return this.result;
  }
  next() {
    this.round++;
    this.reset(true);
  }
}
