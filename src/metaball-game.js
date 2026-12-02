export const BOARD_SIZE = 640;
export const FIELD_THRESHOLD = .421875;
export const gamePalette = [
  { name: 'gold', rgb: [164, 120, 39] },
  { name: 'green', rgb: [94, 117, 69] },
  { name: 'blue', rgb: [108, 160, 187] },
  { name: 'red', rgb: [167, 58, 53] },
  { name: 'yellow', rgb: [213, 173, 0] },
];
export const shapeNames = { circle: 'circle', square: 'rounded square', diamond: 'rounded diamond', cat: 'cat', dog: 'dog' };
export const shapeBudgets = { circle: 4, square: 6, diamond: 6, cat: 10, dog: 12 };
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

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
  return Math.max(0, 1 - distance) ** 3;
}
export function fieldAt(x, y, balls) {
  let field = 0;
  for (const ball of balls) field += contribution(x, y, ball);
  return field;
}
export function radiusAt(elapsed, mode = 'precision') {
  // Time only, never pressure. The slow, linear ramp makes a release learnable.
  return clamp(3 + Math.max(0, elapsed) / 1000 * (mode === 'precision' ? 52 : 45), 3, 235);
}

function roundedPolygon(vertices, radius = .045) {
  const output = [];
  for (let i = 0; i < vertices.length; i++) {
    const previous = vertices[(i + vertices.length - 1) % vertices.length];
    const vertex = vertices[i], next = vertices[(i + 1) % vertices.length];
    const before = Math.hypot(previous[0] - vertex[0], previous[1] - vertex[1]);
    const after = Math.hypot(next[0] - vertex[0], next[1] - vertex[1]);
    const r = Math.min(radius, before * .35, after * .35);
    const a = [vertex[0] + (previous[0] - vertex[0]) * r / before, vertex[1] + (previous[1] - vertex[1]) * r / before];
    const b = [vertex[0] + (next[0] - vertex[0]) * r / after, vertex[1] + (next[1] - vertex[1]) * r / after];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10, u = 1 - t;
      output.push([u * u * a[0] + 2 * u * t * vertex[0] + t * t * b[0], u * u * a[1] + 2 * u * t * vertex[1] + t * t * b[1]]);
    }
  }
  return output;
}
const polygons = {
  diamond: roundedPolygon([[0, -.49], [.49, 0], [0, .49], [-.49, 0]], .09),
  cat: roundedPolygon([
    [-.28, -.48], [-.06, -.36], [.12, -.36], [.34, -.48], [.3, -.15], [.22, -.02],
    [.26, .12], [.35, .37], [.4, .43], [.37, .49], [-.29, .49], [-.4, .4],
    [-.42, .25], [-.49, .2], [-.54, .26], [-.6, .24], [-.6, .14], [-.54, .06],
    [-.43, .06], [-.34, .15], [-.3, .29], [-.23, .08], [-.24, -.05], [-.3, -.16],
  ], .055),
  dog: roundedPolygon([
    [-.54, -.25], [-.31, -.29], [-.26, -.44], [-.13, -.46], [-.02, -.32],
    [.24, -.25], [.4, -.41], [.48, -.39], [.43, -.19], [.34, -.08], [.3, .14],
    [.38, .38], [.32, .44], [.23, .42], [.12, .17], [-.04, .17], [-.1, .44],
    [-.22, .44], [-.25, .35], [-.2, .1], [-.32, -.02], [-.49, -.06], [-.55, -.13],
  ], .055),
};
export function polygonContains(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
export function makeTarget(shape = 'circle', random = Math.random, precision = false) {
  if (!(shape in shapeNames)) shape = 'circle';
  if (precision) return { shape: 'circle', x: 170 + random() * 300, y: 170 + random() * 300, r: 70 + random() * 65 };
  return { shape, x: 320, y: 320, scale: 490, r: 176 };
}
export function targetContour(target) {
  if (target.shape === 'circle') return Array.from({ length: 160 }, (_, i) => {
    const angle = i / 160 * Math.PI * 2;
    return { x: target.x + Math.cos(angle) * target.r, y: target.y + Math.sin(angle) * target.r };
  });
  if (target.shape === 'square') {
    const half = .39 * target.scale, radius = .075 * target.scale;
    const points = [];
    for (let corner = 0; corner < 4; corner++) {
      const cx = target.x + (corner === 0 || corner === 3 ? 1 : -1) * (half - radius);
      const cy = target.y + (corner < 2 ? 1 : -1) * (half - radius);
      for (let i = 0; i <= 18; i++) {
        const angle = corner * Math.PI / 2 + i / 18 * Math.PI / 2;
        points.push({ x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) });
      }
    }
    return points;
  }
  return polygons[target.shape].map(([x, y]) => ({ x: target.x + x * target.scale, y: target.y + y * target.scale }));
}
export function targetContains(x, y, target, contour) {
  if (target.shape === 'circle') return (x - target.x) ** 2 + (y - target.y) ** 2 <= target.r ** 2;
  return polygonContains(x, y, contour || targetContour(target));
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
  const contour = targetContour(target);
  let left = 0, top = 0, right = BOARD_SIZE, bottom = BOARD_SIZE;
  for (const ball of balls) {
    left = Math.min(left, ball.x - ball.r * 2); top = Math.min(top, ball.y - ball.r * 2);
    right = Math.max(right, ball.x + ball.r * 2); bottom = Math.max(bottom, ball.y + ball.r * 2);
  }
  const step = Math.max(right - left, bottom - top) / resolution;
  let targetArea = 0, paintArea = 0, intersection = 0;
  for (let y = top + step / 2; y < bottom; y += step) {
    for (let x = left + step / 2; x < right; x += step) {
      const targetPixel = targetContains(x, y, target, contour);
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
  constructor(random = Math.random) {
    this.random = random; this.mode = 'precision'; this.shape = 'square'; this.ballMode = 'endless';
    this.round = 1; this.balls = []; this.active = null; this.result = null;
    this.target = makeTarget('circle', random, true);
  }
  get limit() { return this.mode === 'precision' ? 1 : this.ballMode === 'limited' ? shapeBudgets[this.shape] : Infinity; }
  get canPaint() { return !this.result && this.balls.length < this.limit; }
  configure({ mode = this.mode, shape = this.shape, ballMode = this.ballMode } = {}) {
    if (!['precision', 'shapes'].includes(mode) || !(shape in shapeNames) || !['endless', 'limited'].includes(ballMode)) throw new Error('Unknown game setting');
    this.mode = mode; this.shape = shape; this.ballMode = ballMode; this.round = 1; this.reset(true);
  }
  reset(newTarget = false) {
    this.balls = []; this.active = null; this.result = null; this.previewScore = null;
    if (newTarget) this.target = makeTarget(this.mode === 'precision' ? 'circle' : this.shape, this.random, this.mode === 'precision');
  }
  begin(x, y, now) {
    if (!this.canPaint || this.active || x < 0 || y < 0 || x > BOARD_SIZE || y > BOARD_SIZE) return false;
    this.active = { x, y, r: 3, started: now, colorIndex: Math.floor(this.random() * gamePalette.length) };
    return true;
  }
  grow(now) { if (this.active) this.active.r = radiusAt(now - this.active.started, this.mode); }
  release(now) {
    if (!this.active) return false;
    this.grow(now); const { started, ...ball } = this.active;
    this.balls.push(ball); this.active = null;
    if (this.mode === 'precision' || this.balls.length >= this.limit) this.finish();
    else this.previewScore = scorePainting(this.balls, this.target);
    return true;
  }
  cancel() { this.active = null; }
  undo() {
    this.cancel();
    if (!this.balls.length) return false;
    this.balls.pop(); this.result = null;
    this.previewScore = this.balls.length ? scorePainting(this.balls, this.target) : null;
    return true;
  }
  finish() {
    if (this.active || !this.balls.length) return null;
    this.result = this.mode === 'precision' ? precisionScore(this.balls[0], this.target) : scorePainting(this.balls, this.target);
    this.result.grade = gradeFor(this.result.percent);
    return this.result;
  }
  next() {
    this.round++;
    if (this.mode === 'shapes') {
      const shapes = Object.keys(shapeNames);
      this.shape = shapes[(shapes.indexOf(this.shape) + 1) % shapes.length];
    }
    this.reset(true);
  }
}
