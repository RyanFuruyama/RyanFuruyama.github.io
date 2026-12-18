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

export const PLAY_ROUNDS = 5;

export class PaintingRun {
  constructor(started) {
    this.started = started;
    this.rounds = [];
  }
  get total() { return this.rounds.reduce((sum, round) => sum + round.percent, 0); }
  get percent() { return this.total / this.rounds.length; }
  get grade() { return this.rounds.length ? gradeFor(this.percent) : '—'; }
  get complete() { return this.rounds.length === PLAY_ROUNDS; }
  get paused() { return this.pausedAt !== undefined; }
  elapsedAt(now) { return (this.pausedAt ?? now) - this.started; }
  resume(now) {
    if (!this.paused || this.complete) return;
    this.started += now - this.pausedAt;
    this.pausedAt = undefined;
  }

  // Only settled shots count. A legal undo can reopen the current round
  // until the next arrow is pressed or the report card is issued.
  record(round, result, now) {
    if (this.paused || round !== this.rounds.length + 1) return;
    this.rounds.push({ percent: result.percent, grade: result.grade });
    this.pausedAt = now;
    if (this.complete) this.elapsed = this.elapsedAt(now);
  }
  reopen(round, now) {
    if (this.complete || round !== this.rounds.length) return;
    this.rounds.pop();
    this.resume(now);
  }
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

const circleRanges = { single: [1, 1], few: [2, 3], many: [4, 6] };
export const difficulties = ['chill', 'normal', 'hard', 'extra'];

export function precisionTarget(circles, random = Math.random, mobile = false) {
  const [low, high] = circleRanges[circles];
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

export const ROUND_GRACE = 4;
const rays = Array.from({ length: 128 }, (_, i) => {
  const angle = i * 2 * Math.PI / 128;
  return [Math.cos(angle), Math.sin(angle)];
});

// Only measure the growing ball. Existing paint and the landing ripple don't count.
function ballSpill(ball, target) {
  if (target.balls.length === 1) return precisionScore(ball, target.balls[0]).spill;
  const { x, y, r } = ball;
  if (target.balls.some(b => Math.hypot(x - b.x, y - b.y) + r <= b.r)) return 0;

  // Integrate circular sectors. Check intermediate radii too, since a ray can
  // exit a concave outline and re-enter another lobe before reaching the rim.
  const centerInside = targetContains(x, y, target);
  let outside = 0;
  for (const [dx, dy] of rays) {
    const rx = dx * r, ry = dy * r;
    let inside = centerInside;
    let start = 0;
    for (let step = 1; step <= 8; step++) {
      let high = step / 8;
      if (targetContains(x + rx * high, y + ry * high, target) === inside) continue;
      let low = high - 1 / 8;
      for (let i = 0; i < 11; i++) {
        const mid = (low + high) / 2;
        if (targetContains(x + rx * mid, y + ry * mid, target) === inside) low = mid;
        else high = mid;
      }
      const edge = (low + high) / 2;
      if (!inside) outside += edge * edge - start * start;
      start = edge;
      inside = !inside;
    }
    if (!inside) outside += 1 - start * start;
  }
  return 100 * outside / rays.length;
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
    this.circles = 'few';
    this.difficulty = 'normal';
    this.round = 1;
    this.reset(true);
  }
  setMobile(mobile) {
    this.mobile = mobile;
    this.sizing = { ...(mobile ? mobileSizing : defaultSizing) };
  }
  get active() { return this.holds.size ? this.holds.values().next().value : null; }
  get pending() { return this.flights[0]; }
  get limit() { return this.target.balls.length; }
  get paint() { return [...this.starters, ...this.balls]; }
  // Only accepted X shots spend grace. Undoing one after a mode switch refunds it.
  get grace() {
    return Math.max(0, this.balls.reduce((left, ball) => left - (ball.graceSpent ?? 0), ROUND_GRACE));
  }
  get hasSpill() {
    return this.flights.some(shot => shot.spill > 1e-9) || this.misses > 0 || this.grace < ROUND_GRACE - 1e-9;
  }
  get remaining() { return this.limit - this.balls.length - this.flights.length - Math.max(0, this.misses - 1); }
  get canPaint() { return !this.result && this.remaining > this.holds.size; }
  get canUndo() {
    const slot = this.balls.length - 1;
    return !this.pending && !this.active && slot >= 0 && (this.difficulty === 'chill' ||
      (this.difficulty === 'normal' && !this.undone.has(slot)));
  }
  configure({ mode = this.mode, circles = this.circles, difficulty = this.difficulty } = {}) {
    if (!Object.hasOwn(circleRanges, circles) || !difficulties.includes(difficulty) || !['firsts', 'seconds'].includes(mode)) throw new Error('Unknown game setting');
    if (mode === this.mode && circles === this.circles) {
      if (difficulty !== this.difficulty && (this.balls.length || this.pending || this.misses || this.undone.size)) {
        this.mixedDifficulty = true;
      }
      this.difficulty = difficulty;
      return;
    }
    this.mode = mode;
    this.circles = circles;
    this.difficulty = difficulty;
    this.round = 1;
    this.reset(true);
  }
  reset(newTarget = false) {
    this.balls = [];
    this.misses = 0;
    this.flights = [];
    this.mixedDifficulty = false;
    this.feedback = '';
    this.undone = new Set();
    this.holds = new Map();
    this.result = null;
    this.previewScore = null;
    if (newTarget) {
      this.target = precisionTarget(this.circles, this.random, this.mobile);
      this.starters = this.mode === 'seconds' ? startingBalls(this.target, this.random) : [];
    }
  }
  // Reserve one slot per contact. Only a release spends the shot.
  begin(x, y, now, id = 'keyboard') {
    if (!this.canPaint || this.holds.has(id) || x < 0 || y < 0 || x > BOARD_SIZE || y > BOARD_SIZE) return false;
    this.holds.set(id, { x, y, r: radiusAt(0, this.sizing), started: now });
    return true;
  }
  grow(now) {
    for (const hold of this.holds.values()) hold.r = radiusAt(now - hold.started, this.sizing);
  }
  release(now, id = 'keyboard') {
    const hold = this.holds.get(id);
    if (!hold) return false;
    this.holds.delete(id);
    const ball = { x: hold.x, y: hold.y, r: radiusAt(now - hold.started, this.sizing) };
    // Simultaneous shots fly together, but spend shared grace in release order.
    if (this.difficulty === 'extra') this.flights.push({ ball, spill: ballSpill(ball, this.target) });
    else {
      this.feedback = '';
      this.accept(ball);
    }
    return true;
  }
  accept(ball) {
    this.balls.push(ball);
    if (!this.remaining) this.finish();
    else this.previewScore = scorePainting(this.paint, this.target);
  }
  // Only the renderer knows when the incoming ball has stopped moving.
  settle() {
    if (!this.pending) return;
    const { ball, spill } = this.flights.shift();
    this.feedback = '';
    const balance = this.grace - spill;
    if (balance >= -1e-9) {
      ball.graceSpent = spill;
      this.accept(ball);
      return this.grace;
    }
    this.misses++;
    this.feedback = this.misses === 1 ? 'extra ball' : 'ob';
    if (!this.remaining) this.finish();
    // Show the overrun during the countdown without charging discarded paint.
    return balance;
  }
  cancel(id) {
    if (id === undefined) this.holds.clear();
    else this.holds.delete(id);
  }
  undo() {
    if (!this.canUndo) return false;
    this.undone.add(this.balls.length - 1);
    this.balls.pop(); this.result = null;
    this.previewScore = this.balls.length ? scorePainting(this.paint, this.target) : null;
    return true;
  }
  finish() {
    if (this.active || this.pending || this.remaining) return null;
    this.result = this.mode === 'firsts' && this.limit === 1 && this.balls.length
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
