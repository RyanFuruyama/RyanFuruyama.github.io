import { sizedRadius } from './ball-settings.js?v=28';

export const BOARD_SIZE = 640;
export const FIELD_THRESHOLD = .421875;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// Fraction of the pulse's extra reach. Reserve the full wash for near-perfect matches.
export function pulseStrength(percent) {
  return ['A', 'A+'].includes(gradeFor(percent)) ? Math.min(percent / 99, 1) ** 5.5 : 0;
}

export const A_THRESHOLD = 93;

export function gradeFor(percent) {
  if (percent >= 98) return 'A+';
  if (percent >= A_THRESHOLD) return 'A';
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
export const ATTACK_ROUNDS = 3;

export class PaintingRun {
  constructor(started, timeAttack = false) {
    this.timeAttack = timeAttack;
    this.limit = timeAttack ? ATTACK_ROUNDS : PLAY_ROUNDS;
    this.undos = 0;
    this.attempts = 0;
    this.started = started;
    this.rounds = [];
  }
  get total() { return this.rounds.reduce((sum, round) => sum + round.percent, 0); }
  get percent() { return this.total / this.rounds.length; }
  get grade() { return this.rounds.length ? gradeFor(this.percent) : '—'; }
  get complete() { return this.rounds.length === this.limit; }
  get points() {
    if (!this.timeAttack || !this.complete) return;
    // Half the speed points remain after 30 seconds. Every extra second still costs points.
    const speed = 10000 / (1 + this.elapsed / 30000);
    return Math.max(0, Math.round(speed + (this.percent - A_THRESHOLD) * 100 - this.undos * 50));
  }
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
    this.attempts++;
    if (this.timeAttack && result.percent < A_THRESHOLD) return;
    const elapsed = this.elapsedAt(now);
    const duration = elapsed - (this.rounds.at(-1)?.elapsed ?? 0);
    this.rounds.push({ percent: result.percent, grade: result.grade, duration, elapsed });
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
  const starters = target.balls.map(ball => {
    const angle = random() * Math.PI * 2;
    const r = ball.r * (.48 + random() * .2);
    const offset = (ball.r - r) * (.45 + random() * .4);
    return { x: ball.x + offset * Math.cos(angle), y: ball.y + offset * Math.sin(angle), r, starter: true };
  });
  // Exact throws must fit within X grace even after merging with the starters.
  // After three reductions each starter's entire field fits inside its circle.
  for (let i = 0; i < 3; i++) {
    if (scorePainting([...starters, ...target.balls], target).percent >= 100 - ROUND_GRACE) break;
    starters.forEach((starter, index) => {
      const center = target.balls[index];
      starter.x += .2 * (center.x - starter.x);
      starter.y += .2 * (center.y - starter.y);
      starter.r *= .8;
    });
  }
  return starters;
}

export function targetContains(x, y, target) {
  return fieldAt(x, y, target.balls) >= FIELD_THRESHOLD;
}

export const ROUND_GRACE = 4;
// Board units are independent of screen size. Above a typical single target,
// each extra unit of area buys only a fifth as much tolerance.
function scoreAreas(target, paint, inside, newSpill, missed) {
  const outside = Math.max(0, paint - inside);
  const error = target - inside + outside;
  const allowance = target - .8 * Math.max(0, target - 90000);
  const weighted = allowance ? error * target / allowance : 0;
  // Subtract the previous field's charge so repeated spill is never billed twice.
  const spillCost = area => area > 0 ? 100 * area / (allowance + area) : 0;
  return {
    percent: inside ? clamp(100 * inside / (inside + weighted), 0, 100) : 0,
    coverage: target ? clamp(100 * inside / target, 0, 100) : 0,
    spill: paint ? clamp(100 * outside / paint, 0, 100) : 0,
    graceCost: missed ? 100 : spillCost(outside) - spillCost(outside - newSpill),
  };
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
  const paint = Math.PI * r * r;
  const score = scoreAreas(Math.PI * R * R, paint, intersection, Math.max(0, paint - intersection));
  return {
    ...score,
    // Keep the precision challenge for a lone ball that barely clips the edge.
    graceCost: Math.max(score.spill, score.graceCost),
    centerError: d, sizeError: r - R,
  };
}

// Accumulate compact-support fields one scanline at a time. Rows are reused
// for the whole shot, including its before/after comparison for level X.
function fillRow(row, balls, left, y, step) {
  row.fill(0);
  for (const ball of balls) {
    const dy = y - ball.y;
    const diameter2 = 4 * ball.r * ball.r;
    const span2 = diameter2 - dy * dy;
    if (span2 <= 0) continue;
    const span = Math.sqrt(span2);
    const start = Math.max(0, Math.ceil((ball.x - span) / step - left - .5));
    const end = Math.min(row.length, Math.ceil((ball.x + span) / step - left - .5));
    for (let i = start; i < end; i++) {
      const dx = (left + i + .5) * step - ball.x;
      const weight = (span2 - dx * dx) / diameter2;
      row[i] += weight * weight * weight;
    }
  }
}

export function scorePainting(balls, target, resolution = 320) {
  if (balls.length === 1 && target.balls.length === 1) return precisionScore(balls[0], target.balls[0]);
  // Align samples across releases, even if the newest ball extends off the board.
  const step = BOARD_SIZE / resolution;
  let left = 0, top = 0, right = resolution, bottom = resolution;
  for (const ball of balls) {
    left = Math.min(left, Math.floor((ball.x - ball.r * 2) / step));
    top = Math.min(top, Math.floor((ball.y - ball.r * 2) / step));
    right = Math.max(right, Math.ceil((ball.x + ball.r * 2) / step));
    bottom = Math.max(bottom, Math.ceil((ball.y + ball.r * 2) / step));
  }
  const last = balls.slice(-1);
  const previous = balls.slice(0, -1);
  const outline = new Float64Array(right - left);
  const before = new Float64Array(right - left);
  const shot = new Float64Array(right - left);
  let targetArea = 0, paintArea = 0, intersection = 0, newSpill = 0, hit = false;
  for (let row = top; row < bottom; row++) {
    const y = (row + .5) * step;
    fillRow(outline, target.balls, left, y, step);
    fillRow(before, previous, left, y, step);
    fillRow(shot, last, left, y, step);
    for (let i = 0; i < outline.length; i++) {
      const inside = outline[i] >= FIELD_THRESHOLD;
      if (inside) targetArea++;
      if (before[i] + shot[i] < FIELD_THRESHOLD) continue;
      paintArea++;
      if (inside) {
        intersection++;
        if (shot[i] >= FIELD_THRESHOLD) hit = true;
      } else if (before[i] < FIELD_THRESHOLD) newSpill++;
    }
  }
  const unit = step * step;
  return scoreAreas(targetArea * unit, paintArea * unit, intersection * unit, newSpill * unit, !hit && newSpill > 0);
}

export class PaintingGame {
  constructor(random = Math.random, mobile = false, timeAttack = false) {
    this.timeAttack = timeAttack;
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
    return this.pending?.score.graceCost > 1e-9 || this.misses > 0 || this.grace < ROUND_GRACE - 1e-9;
  }
  get remaining() { return this.limit - this.balls.length - this.flights.length - Math.max(0, this.misses - 1); }
  get canPaint() { return !this.result && this.remaining > this.holds.size; }
  get canUndo() {
    const slot = this.balls.length - 1;
    return !this.pending && !this.active && slot >= 0 && (this.timeAttack || this.difficulty === 'chill' ||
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
  begin(x, y, now, id = 'default') {
    if (!this.canPaint || this.holds.has(id) || x < 0 || y < 0 || x > BOARD_SIZE || y > BOARD_SIZE) return false;
    this.holds.set(id, { x, y, r: radiusAt(0, this.sizing), started: now });
    return true;
  }
  grow(now) {
    for (const hold of this.holds.values()) hold.r = radiusAt(now - hold.started, this.sizing);
  }
  release(now, id = 'default') {
    const hold = this.holds.get(id);
    if (!hold) return false;
    this.holds.delete(id);
    const ball = { x: hold.x, y: hold.y, r: radiusAt(now - hold.started, this.sizing) };
    // Simultaneous shots fly together, but spend shared grace in release order.
    if (this.difficulty === 'extra') {
      // Later flights must wait for earlier rejections before measuring their field.
      this.flights.push({ ball, score: this.pending ? null : scorePainting([...this.paint, ball], this.target) });
      if (this.timeAttack) this.settle();
    } else {
      this.feedback = '';
      this.accept(ball);
    }
    return ball;
  }
  accept(ball, score) {
    this.balls.push(ball);
    if (!this.remaining) this.finish(score);
    else this.previewScore = score ?? scorePainting(this.paint, this.target);
  }
  // Only the renderer knows when the incoming ball has stopped moving.
  settle() {
    if (!this.pending) return;
    const { ball, score } = this.flights.shift();
    this.feedback = '';
    const balance = this.grace - score.graceCost;
    if (balance >= -1e-9) {
      ball.graceSpent = score.graceCost;
      this.accept(ball, score);
    } else {
      this.misses++;
      this.feedback = this.misses === 1 ? 'extra ball' : 'ob';
      if (!this.remaining) this.finish();
    }
    if (this.pending) this.pending.score = scorePainting([...this.paint, this.pending.ball], this.target);
    return balance >= -1e-9 ? this.grace : balance;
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
  finish(score) {
    if (this.active || this.pending || this.remaining) return null;
    this.result = score ?? scorePainting(this.paint, this.target);
    this.result.grade = gradeFor(this.result.percent);
    return this.result;
  }
  next() {
    this.round++;
    this.reset(true);
  }
}
