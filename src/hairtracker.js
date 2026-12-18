import { addSettingsLink, icon, playHeader, playAbout, crayonFilter, playChoice, selectChoice } from './play-ui.js?v=5';
import { playbackIcon } from './playback-icons.js?v=1';
import { bindHairColorPicker } from './hair-color-picker.js?v=6';

const production = { sparse: 74, typical: 228, dense: 430 }; // meters per day, supplied rough model
const pixelsPerMm = 5;
const segmentLength = 6;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const point = (x, y) => ({ x, y, vx: 0, vy: 0 });

// Coordinates from the original jar drawing. Keep the corner and glass
// details at a fixed scale and extend the straight runs between them.
const jarOutline = `M47 550.16 L229 550.16 C253.853 550.16 274 530.075 274 505.223 L274 62.1602
C274 42.614 247.137 33.6804 241.488 31.0378 C240.093 30.3854 242.296 29.6627 243.556 28.7777
C285.596 -.749798 159.228 2.16022 141.5 2.16022 C123.773 2.16022 -10.3401 -1.71935 31.9202 28.7284
C33.1911 29.6441 35.4431 30.4115 34.0576 31.1422 C28.5331 34.0556 2 43.6259 2 62.1602
L2 505.182 C2 530.035 22.1472 550.16 47 550.16 Z`;
const jarBaseDetail = `M66 525.16 C90.0965 519.878 149.032 512.483 192 525.16`;
const jarBottomBubble = `
M256 468.66 C266.5 468.66 274.008 510.771 252.507 529.771 C234.007 546.119 207.586 540.271 208.005 529.771
C208.344 521.271 227.502 518.66 238.5 507.16 C251.841 493.211 241.5 468.66 256 468.66 Z`;
const jarTopBubble = `
M21.9291 107.519 C12.6902 112.509 6.81719 88.6137 18.3817 62.354
C24.2963 48.9236 48.539 42.0618 50.6796 52.3498 C52.3123 60.1974 40.7495 59.7289 32.7972 77.5337
C27.445 89.5172 28.8856 103.763 21.9291 107.519 Z`;

function jarBounds(width, height, controlsEdge, nav, stackedInset) {
  // Leave room on both sides for strands that spill over the rim.
  const top = nav?.jarTop ?? height * .19;
  const jarWidth = controlsEdge === undefined
    ? stackedInset === undefined ? Math.min(width * .5 - 8, 398) : Math.max(36, width - 2 * stackedInset)
    : clamp(width - controlsEdge - 24, 36, 360);
  const centered = (width - jarWidth) / 2;
  const left = controlsEdge === undefined ? centered
    : Math.max(controlsEdge, Math.min(centered + width * .075, width - jarWidth - 24));
  let bottom = height - 24;
  if (nav && left < nav.right && left + jarWidth > nav.left && top < nav.bottom && bottom > nav.top - 16) {
    bottom = Math.max(top + 12, nav.top - 16);
  }
  return { left, top, width: jarWidth, height: bottom - top };
}

function jarDetailScale({ width, height }) {
  return Math.min(.72, width / 180, height / 260);
}

function resizeJarPath(path, { width, height }) {
  const scale = jarDetailScale({ width, height });
  function map(value, original, size, start, end) {
    if (value <= start) return value * scale;
    if (value >= original - end) return size - (original - value) * scale;
    const fraction = (value - start) / (original - start - end);
    return start * scale + fraction * (size - (start + end) * scale);
  }
  return path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => {
    return `${map(Number(x), 276, width, 68, 68).toFixed(2)} ${map(Number(y), 553, height, 112, 90).toFixed(2)}`;
  });
}

const contactCellSize = 12;
const hairGap = 3;
const fillColumns = 5;
const fillBand = 24;

function pileReachesRim(strands, jar, mouth) {
  let atRim = 0, belowRim = 0;
  const fullRow = (1 << fillColumns) - 1;
  for (const strand of strands) {
    for (const p of strand.points) {
      const depth = p.y - mouth;
      if (p.jarSide !== 0 || depth < 0 || depth >= fillBand * 2) continue;
      const column = Math.floor((p.x - jar.left) / jar.width * fillColumns);
      if (column < 0 || column >= fillColumns) continue;
      if (depth < fillBand) atRim |= 1 << column;
      else belowRim |= 1 << column;
      if (atRim === fullRow && belowRim === fullRow) return true;
    }
  }
  return false;
}

function hairSegments(strands) {
  const segments = [];
  for (const strand of strands) {
    for (let j = 0; j < strand.points.length - 1; j++) {
      segments.push({ strand, j, a: strand.points[j], b: strand.points[j + 1] });
    }
  }
  return segments;
}

function indexHairSegments(cells, segments, stride) {
  for (const segment of segments) {
    const { a, b } = segment;
    const x0 = Math.floor((Math.min(a.x, b.x) - hairGap) / contactCellSize);
    const x1 = Math.floor((Math.max(a.x, b.x) + hairGap) / contactCellSize);
    const y0 = Math.floor((Math.min(a.y, b.y) - hairGap) / contactCellSize);
    const y1 = Math.floor((Math.max(a.y, b.y) + hairGap) / contactCellSize);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const key = y * stride + x;
        const bucket = cells.get(key);
        if (bucket) bucket.push(segment);
        else cells.set(key, [segment]);
      }
    }
  }
}

export class HairWorld {
  constructor(width = 640, height = 520, { jar = false } = {}) {
    this.width = width;
    this.height = height;
    this.jar = jar ? jarBounds(width, height) : null;
    this.jarFull = false;
    this.jarFillCheck = 0;
    this.density = 'typical';
    this.speed = 1;
    this.color = '#2b201b';
    this.sinceCutMm = 0;
    this.totalMm = 0;
    this.pieces = [];
    this.anchor = null;
    this.settledContacts = null;
    this.strand = this.newStrand(8);
  }
  newStrand(segments = 1) {
    const inset = this.jar ? .1 : .25;
    this.rootFraction = inset + Math.random() * (1 - 2 * inset);
    const x = this.rootX;
    return {
      points: Array.from({ length: segments + 1 }, (_, i) => point(x + Math.sin(i * .45) * 2, -6 + i * segmentLength)),
      rests: Array(segments).fill(segmentLength), color: this.color,
    };
  }
  get rootX() {
    if (!this.jar) return this.width * this.rootFraction;
    const { left, width } = this.jar;
    return left + width * this.rootFraction;
  }
  get rate() { return production[this.density] * 1000 / 86400 * this.speed; }
  get floor() { return this.jar ? this.jar.top + this.jar.height - 6 : this.height - 30; }
  resize(width, height, controlsEdge, nav, stackedInset) {
    const oldJar = this.jar;
    const newJar = oldJar ? jarBounds(width, height, controlsEdge, nav, stackedInset) : null;
    const floor = newJar ? newJar.top + newJar.height - 6 : height - 30;
    const ratio = oldJar ? newJar.width / oldJar.width : width / this.width;
    for (const strand of [this.strand, ...this.pieces]) {
      strand.moving = null;
      strand.sleeping = false; strand.quietTime = 0;
      for (const p of strand.points) {
        p.x = newJar ? newJar.left + (p.x - oldJar.left) * ratio : p.x * ratio;
        if (oldJar && p.y >= oldJar.top) {
          p.y = newJar.top + (p.y - oldJar.top) * newJar.height / oldJar.height;
        }
        p.vx = 0; p.vy = 0;
        p.y = Math.min(p.y, floor);
      }
    }
    this.width = width; this.height = height;
    this.jar = newJar;
    this.jarFull = false;
    this.jarFillCheck = 0;
    this.anchor = null;
    this.settledContacts = null;
  }
  setColor(color) { this.color = color; this.strand.color = color; }
  grow(seconds, spacing = segmentLength) {
    const mm = this.rate * seconds;
    this.sinceCutMm += mm; this.totalMm += mm;
    const strand = this.strand;
    strand.rests[0] += mm * pixelsPerMm;
    // Feed material from the follicle, so new growth pushes the existing hair down.
    while (strand.rests[0] >= spacing * 2) {
      const a = strand.points[0], b = strand.points[1];
      const fraction = spacing / strand.rests[0];
      const p = point(a.x + (b.x - a.x) * fraction, a.y + (b.y - a.y) * fraction);
      strand.points.splice(1, 0, p);
      strand.rests[0] -= spacing;
      strand.rests.splice(1, 0, spacing);
    }
    // Preserve length while reducing resolution on exceptionally long sessions.
    if (strand.points.length > 900) {
      if (this.anchor) this.settledContacts = null;
      for (let i = strand.points.length - 2; i > 20; i -= 2) {
        if (strand.points[i] === this.anchor) continue;
        strand.rests[i - 1] += strand.rests[i];
        strand.rests.splice(i, 1); strand.points.splice(i, 1);
      }
    }
  }
  releasePool() {
    if (!this.anchor) return;
    this.anchor = null;
    this.settledContacts = null;
  }
  cut(hit) {
    if (!hit) return false;
    const { strand, i } = hit;
    const t = clamp(hit.t, .1, .9);
    const a = strand.points[i], b = strand.points[i + 1];
    const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
    if (strand === this.strand && i === 0 && y < 0) return false;
    const tip = point(x, y), looseTip = point(x + .8, y + .8);
    const tail = {
      points: [looseTip, ...strand.points.slice(i + 1)],
      rests: [strand.rests[i] * (1 - t), ...strand.rests.slice(i + 1)], color: strand.color,
    };
    strand.points = [...strand.points.slice(0, i + 1), tip];
    strand.rests = [...strand.rests.slice(0, i), strand.rests[i] * t];
    if (strand === this.strand) this.releasePool();
    if (strand.sleeping || strand.moving) this.settledContacts = null;
    strand.moving = null;
    strand.sleeping = false; strand.quietTime = 0;
    for (const p of [...strand.points, ...tail.points]) { p.vx = 0; p.vy = 0; }
    this.pieces.push(tail);
    if (strand === this.strand) this.sinceCutMm = 0;
    return true;
  }
  snip() {
    const released = this.strand;
    // Keep the buried end in place. The falling section shares its last
    // point with the pile so the drawing stays a single continuous strand.
    if (this.anchor) {
      let end = released.points.indexOf(this.anchor);
      // A fold can already be lying across the pile while growth is still
      // pushing it sideways. Leave a short hinge below the first low point.
      const surface = this.settledContacts?.surface;
      for (let i = 1; i + 6 < end; i++) {
        const { x, y } = released.points[i];
        const column = surface && this.jar ? Math.floor((x - this.jar.left) / this.jar.width * surface.length) : -1;
        if (y >= (surface?.[column] ?? this.floor) - 6) {
          end = i + 6;
          break;
        }
      }
      released.moving = { points: released.points.slice(0, end + 1), rests: released.rests.slice(0, end) };
      this.releasePool();
    }
    released.sleeping = false; released.quietTime = 0;
    for (const p of released.points) { p.vx = 0; p.vy = 0; }
    this.pieces.push(released);
    this.strand = this.newStrand();
    this.sinceCutMm = 0;
    return true;
  }
  clear() {
    this.releasePool();
    this.pieces = [];
    this.settledContacts = null;
    this.jarFull = false;
    this.jarFillCheck = 0;
  }
  advance(seconds, mobile = false) {
    // Longer mobile segments reduce contact checks without changing growth.
    this.grow(seconds, mobile ? 9 : segmentLength);
    // Bound catch-up on phones. A slow frame should not make the next one
    // run up to seven full simulations. Growth still uses real elapsed time.
    const simulationTime = Math.min(seconds, mobile ? .05 : .067);
    const steps = Math.max(1, mobile ? Math.round(simulationTime * 60) : Math.ceil(simulationTime * 90));
    for (let i = 0; i < steps; i++) this.step(simulationTime / steps, mobile);
  }
  step(dt, mobile = false) {
    if (!dt) return;
    const root = this.strand.points[0], floor = this.floor;
    const jar = this.jar;
    const detailScale = jar ? jarDetailScale(jar) : 0;
    const cornerRadius = 45 * detailScale;
    const mouth = jar ? jar.top + 22 * detailScale : 0;
    const left = jar?.left ?? 0;
    const right = jar ? left + jar.width : 0;
    if (jar && !this.jarFull) {
      this.jarFillCheck += dt;
      if (this.jarFillCheck >= .2) {
        this.jarFillCheck = 0;
        this.jarFull = pileReachesRim([this.strand, ...this.pieces], jar, mouth);
      }
    }
    const loose = this.pieces.filter((piece) => !piece.sleeping);
    // Keep the pooled tail in the collision grid. Only simulate from the
    // follicle to the last point laid down, sharing that fixed endpoint.
    if (!mobile) this.releasePool();
    const end = this.anchor ? this.strand.points.indexOf(this.anchor) : this.strand.points.length - 1;
    const active = this.anchor ? {
      points: this.strand.points.slice(0, end + 1), rests: this.strand.rests.slice(0, end),
    } : this.strand;
    const strands = [active];
    const pins = new Set([root, this.anchor]);
    for (const piece of loose) {
      const moving = piece.moving || piece;
      strands.push(moving);
      if (piece.moving) pins.add(moving.points.at(-1));
      moving.supported = false;
    }
    const particles = strands.flatMap((strand) => strand.points);
    // Leave spare columns for the contact radius beyond either scene edge.
    const stride = Math.ceil(this.width / contactCellSize) + 4;
    const cellKey = (p) => Math.floor(p.y / contactCellSize) * stride + Math.floor(p.x / contactCellSize);
    if (!this.settledContacts) {
      const settled = this.pieces.filter((piece) => piece.sleeping);
      if (this.anchor) settled.push({ points: this.strand.points.slice(end) });
      for (const piece of loose) {
        if (piece.moving) settled.push({ points: piece.points.slice(piece.moving.points.length - 1) });
      }
      // Sample the top of the fixed pile across the jar. Empty columns
      // count as glass floor, so a single peak cannot raise the whole bed.
      const surface = new Float32Array(12).fill(floor);
      const segments = new Map(), points = new Map();
      indexHairSegments(segments, hairSegments(settled), stride);
      for (const piece of settled) {
        for (const p of piece.points) {
          if (jar && p.x >= left && p.x < right) {
            const column = Math.floor((p.x - left) / jar.width * surface.length);
            surface[column] = Math.min(surface[column], p.y);
          }
          const key = cellKey(p);
          const bucket = points.get(key);
          if (bucket) bucket.push(p);
          else points.set(key, [p]);
        }
      }
      const bed = surface.reduce((sum, y) => sum + y, 0) / surface.length;
      this.settledContacts = { segments, points, bed, surface };
    }
    const inverseMass = (p) => pins.has(p) ? 0 : 1;
    const spilling = jar && (this.jarFull || particles.some((p) => p.jarSide));
    const rimEdges = [left, right];
    const rootX = this.rootX;
    const damping = dt * Math.exp(-3 * dt);
    const previous = particles.map((p) => ({ x: p.x, y: p.y }));
    for (const p of particles) {
      if (!inverseMass(p)) continue;
      p.x += p.vx * damping;
      p.y += p.vy * damping + 700 * dt * dt;
      if (this.jarFull && p.y >= mouth - 24 && p.y < mouth) {
        // Help a fold that is already at the opening tip past the lip.
        if (p.x >= left && p.x < left + 14) p.x -= 1400 * dt * dt;
        if (p.x <= right && p.x > right - 14) p.x += 1400 * dt * dt;
      }
    }
    const distanceConstraint = (a, b, rest, strength = 1) => {
      const dx = b.x - a.x, dy = b.y - a.y;
      const distance = Math.sqrt(dx * dx + dy * dy) || .0001;
      const wa = inverseMass(a), wb = inverseMass(b);
      if (!wa && !wb) return;
      const correction = (distance - rest) / (wa + wb) * strength;
      a.x += dx / distance * correction * wa; a.y += dy / distance * correction * wa;
      b.x -= dx / distance * correction * wb; b.y -= dy / distance * correction * wb;
    };
    const boundaries = () => {
      root.x = rootX; root.y = -6;
      for (const p of particles) {
        if (!inverseMass(p)) continue;
        p.x = clamp(p.x, 3, this.width - 3); p.y = clamp(p.y, -12, floor);
        if (!jar) continue;
        if (p.y < mouth) {
          p.jarSide = undefined;
          continue;
        }
        // Once below the rim, a point stays on its side of the glass until
        // it rises back above the opening. The floor also catches spills.
        p.jarSide ??= this.jarFull ? Math.sign(p.x - clamp(p.x, jar.left, right)) : 0;
        if (p.jarSide < 0) p.x = Math.min(p.x, jar.left - 3);
        else if (p.jarSide > 0) p.x = Math.max(p.x, right + 3);
        else {
          const corner = clamp(1 - (floor - p.y) / cornerRadius, 0, 1);
          const inset = 3 + cornerRadius * (1 - Math.sqrt(1 - corner ** 2));
          p.x = clamp(p.x, jar.left + inset, right - inset);
        }
      }
      if (!spilling) return;
      for (const strand of strands) {
        for (let i = 1; i < strand.points.length; i++) {
          const a = strand.points[i - 1], b = strand.points[i];
          if (a.y <= mouth && b.y <= mouth) continue;
          const low = Math.min(a.x, b.x), high = Math.max(a.x, b.x);
          for (const edge of rimEdges) {
            if (low >= edge || high <= edge) continue;
            const t = (edge - a.x) / (b.x - a.x);
            const overlap = a.y * (1 - t) + b.y * t - mouth + 2;
            if (overlap <= 0) continue;
            // Support the strand where it crosses the lip so the outside end
            // can hang while the portion inside stays behind the glass.
            const wa = inverseMass(a) * (1 - t), wb = inverseMass(b) * t;
            if (!wa && !wb) continue;
            const correction = overlap / (wa * (1 - t) + wb * t);
            a.y -= correction * wa;
            b.y -= correction * wb;
          }
        }
      }
    };
    let landingIndex = end + 1;
    const resolveContacts = (segments, strand, p, i, wp, fixed) => {
      if (!segments) return;
      for (const { strand: other, j, a, b } of segments) {
        if (other === strand && Math.abs(i - j) <= 2) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        let nx = p.x - a.x - t * dx, ny = p.y - a.y - t * dy;
        const distanceSquared = nx * nx + ny * ny;
        if (distanceSquared >= hairGap * hairGap) continue;
        if (mobile && fixed) {
          strand.supported = true;
          if (strand === active) landingIndex = Math.min(landingIndex, i);
        }
        if (mobile && !strand) other.supported = true;
        const distance = Math.sqrt(distanceSquared);
        if (distance < .0001) { nx = -dy; ny = dx; }
        const norm = distance < .0001 ? Math.hypot(nx, ny) || 1 : distance;
        nx /= norm; ny /= norm;
        const wa = fixed ? 0 : inverseMass(a), wb = fixed ? 0 : inverseMass(b);
        const denominator = wp + wa * (1 - t) ** 2 + wb * t * t;
        if (!denominator) continue;
        const correction = (hairGap - distance) / denominator;
        p.x += nx * correction * wp; p.y += ny * correction * wp;
        if (wa) { a.x -= nx * correction * (1 - t); a.y -= ny * correction * (1 - t); }
        if (wb) { b.x -= nx * correction * t; b.y -= ny * correction * t; }
      }
    };
    // Endpoints move during constraint solving, but the connections don't.
    const movingSegments = hairSegments(strands);
    const contacts = () => {
      const cells = new Map();
      indexHairSegments(cells, movingSegments, stride);
      for (const strand of strands) {
        strand.points.forEach((p, i) => {
          const key = cellKey(p);
          const wp = inverseMass(p);
          resolveContacts(cells.get(key), strand, p, i, wp, false);
          // Settled clippings remain solid without doing physics against one another.
          if (wp) resolveContacts(this.settledContacts.segments.get(key), strand, p, i, wp, true);
        });
      }
      // A long moving segment can hit a settled point between its endpoints.
      if (this.settledContacts.points.size) {
        for (const [key, segments] of cells) {
          for (const p of this.settledContacts.points.get(key) || []) {
            resolveContacts(segments, null, p, 0, 0, false);
          }
        }
      }
    };
    const iterations = mobile ? 12 : 28;
    const contactInterval = mobile ? 4 : 2;
    for (let iteration = 0; iteration < iterations; iteration++) {
      for (const strand of strands) {
        // A weak bending constraint supplies passive springiness, with no
        // animated target shape. Gravity is free to collapse unsupported loops.
        for (let i = 0; i < strand.points.length - 2; i++) {
          const a = strand.points[i], b = strand.points[i + 2];
          const draping = spilling && (a.jarSide || b.jarSide) && a.jarSide !== b.jarSide;
          distanceConstraint(a, b, (strand.rests[i] + strand.rests[i + 1]) * .98, draping ? .004 : .035);
        }
        for (let j = 0; j < strand.rests.length; j++) {
          const i = iteration % 2 ? strand.rests.length - 1 - j : j;
          distanceConstraint(strand.points[i], strand.points[i + 1], strand.rests[i]);
        }
      }
      boundaries();
      if ((iteration + 1) % contactInterval === 0) { contacts(); boundaries(); }
    }
    particles.forEach((p, i) => {
      if (!inverseMass(p)) { p.vx = 0; p.vy = 0; return; }
      p.vx = clamp((p.x - previous[i].x) / dt, -180, 180);
      p.vy = clamp((p.y - previous[i].y) / dt, -240, 240);
      if (p.y >= floor - .05) { p.vy = Math.min(0, p.vy); p.vx *= .65; }
      if (Math.abs(p.vx) < .03) p.vx = 0;
      if (Math.abs(p.vy) < .03) p.vy = 0;
    });
    if (mobile) {
      for (let i = 1; i <= end && i < landingIndex; i++) {
        if (active.points[i].y >= floor - .5) landingIndex = i;
      }
      if (landingIndex <= end) {
        // Let the latest fold slide outward before it sets. Higher peaks
        // need more slack than a strand landing on an even layer.
        const rise = Math.max(0, this.settledContacts.bed - active.points[landingIndex].y);
        const slack = 14 + Math.min(24, Math.ceil(rise / 3));
        landingIndex = Math.min(end, landingIndex + slack);
      }
      if (landingIndex <= end && active.points[landingIndex] !== this.anchor) {
        this.anchor = active.points[landingIndex];
        for (let i = landingIndex; i <= end; i++) active.points[i].vx = active.points[i].vy = 0;
        this.settledContacts = null;
      }
    }
    for (const clipping of loose) {
      const piece = clipping.moving || clipping;
      // The pile can support a clipping without it ever touching the floor.
      const grounded = piece.points.some((p) => p.y >= floor - 3);
      const supported = grounded || (mobile && (!!clipping.moving || piece.supported));
      if (mobile) {
        // Measure actual travel over a quarter second. Contact corrections
        // can produce high instantaneous velocities in a stationary coil.
        if (!piece.quietTime && !supported) continue;
        if (supported) {
          for (const p of piece.points) {
            if (p.vx * p.vx + p.vy * p.vy < 40 ** 2) { p.vx *= .7; p.vy *= .7; }
          }
        }
        if (!piece.quietTime) {
          for (const p of piece.points) { p.restX = p.x; p.restY = p.y; }
        }
        piece.quietTime = (piece.quietTime || 0) + dt;
        if (piece.quietTime < .25) continue;
        piece.quietTime = 0;
        if (!supported) continue;
        // Ignore local vibration while a whole coil is at rest, but never
        // freeze a loose end that's still falling into the jar.
        let travel = 0, peak = 0;
        for (const p of piece.points) {
          const d2 = (p.x - p.restX) ** 2 + (p.y - p.restY) ** 2;
          travel += d2;
          peak = Math.max(peak, d2);
        }
        if (peak > 10 ** 2 || travel > piece.points.length * 4 ** 2) continue;
      } else {
        const quiet = piece.points.every((p) => Math.hypot(p.vx, p.vy) < 1);
        piece.quietTime = quiet && grounded ? (piece.quietTime || 0) + dt : 0;
        if (piece.quietTime <= .5) continue;
      }
      clipping.sleeping = true;
      clipping.moving = null;
      this.settledContacts = null;
      for (const p of piece.points) { p.vx = 0; p.vy = 0; }
    }
  }
}

const hairColors = [
  ['#171413', 'black'], ['#70432d', 'chestnut'], ['#ae542e', 'copper'],
  ['#d9bb78', 'blonde'], ['#e0dbd1', 'silver'],
];
const hairSpeeds = [1, 2, 4, 10];
const densityNames = ['sparse', 'typical', 'dense'];
function formatLength(mm) {
  if (mm < 10) return `${mm.toFixed(1)} mm`;
  if (mm < 1000) return `${(mm / 10).toFixed(1)} cm`;
  return `${(mm / 1000).toFixed(2)} m`;
}

function formatTime(seconds) {
  const duration = Math.floor(seconds);
  const hours = Math.floor(duration / 3600);
  const minutes = Math.floor(duration / 60) % 60;
  const clock = [minutes, duration % 60].map((part) => String(part).padStart(2, '0')).join(':');
  return hours ? `${hours}:${clock}` : clock;
}

export function createHairTrackerPreview() {
  const preview = document.createElement('span');
  preview.className = 'hair-card-preview';
  preview.setAttribute('aria-hidden', 'true');
  const bounds = { width: 320, height: 444 };
  const outline = resizeJarPath(jarOutline, bounds);
  preview.innerHTML = `
    <svg class="hair-card-glass" viewBox="0 0 400 512">
      <path transform="translate(40 56)" d="${outline}" />
    </svg>
    <svg class="hair-card-drawing" viewBox="0 0 400 512">
      <defs>${crayonFilter('hair-preview-crayon')}</defs>
      <g class="hair-card-accents">
        <circle cx="283" cy="220" r="66" />
        <circle cx="303" cy="223" r="67" />
        <circle cx="320" cy="229" r="62" />
      </g>
      <path class="hair-card-strand" d="M88 0 C88 65 85 124 83 197 S82 379 72 445
        C68 475 69 489 82 489 C96 489 93 469 111 468 C129 468 129 481 149 478
        C177 474 172 460 196 460 C221 460 220 468 243 466 C261 464 265 451 283 455
        C299 458 292 470 318 470 C340 470 343 489 324 491 C303 493 298 480 278 482
        C259 483 243 491 225 487 C208 483 211 472 192 474 C171 476 162 490 143 490
        C122 490 131 479 113 480 C101 480 105 495 87 495 C74 495 73 483 82 480
        C94 476 94 463 110 462 C131 459 137 475 153 471 C172 466 176 453 196 454
        C225 454 220 460 241 460 C260 460 263 445 284 449 C310 455 299 464 319 464
        C346 464 352 488 333 494 C315 501 296 489 278 488 C263 487 244 500 224 493
        C210 489 210 479 192 480 C171 483 165 496 143 496 C125 496 129 486 114 486" />
      <g class="hair-card-outline" transform="translate(40 56)" filter="url(#hair-preview-crayon)">
        <path d="${outline}" />
        <path d="${resizeJarPath(jarTopBubble, bounds)} ${resizeJarPath(jarBottomBubble, bounds)} ${resizeJarPath(jarBaseDetail, bounds)}" />
      </g>
    </svg>`;
  return preview;
}

export function createHairTracker() {
  const element = document.createElement('section');
  element.className = 'play-project hairtracker';
  element.setAttribute('aria-label', 'hairtracker interactive toy');
  element.innerHTML = `
    ${playHeader('hairtracker', 'all the hair you are growing<br>in real time but it is one strand')}
      <div class="hair-scene">
        <canvas tabindex="0" aria-label="Growing hair strand. Use the cut button to snip it, or press X."></canvas>
        <svg class="hair-jar" aria-hidden="true">
          <defs>${crayonFilter('hair-jar-crayon')}</defs>
          <g stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" filter="url(#hair-jar-crayon)">
            <path class="hair-jar-body" />
            <path class="hair-jar-highlights" fill="none" />
          </g>
        </svg>
        <svg class="hair-jar-bubble hair-jar-bubble-outlines" aria-hidden="true">
          <g stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" filter="url(#hair-jar-crayon)">
            <path class="hair-jar-bubble-top-stroke" />
            <path class="hair-jar-bubble-bottom-stroke" />
          </g>
        </svg>
        <!-- <p class="hair-hint">one strand, quietly growing.</p> -->
      </div>
    <div class="play-panel">
    <details class="play-model">
      ${playAbout()}
      <div class="play-model-copy" tabindex="0">
      <p>A model of total hair production across ~five million follicles, summed to one strand.</p>
      <p>Scalp hair grows around 0.35 mm/day. Total, that’s ~25-38 meters/day.</p>
      <p>For the rest of the body, I assume an average of 0.01, 0.04, or 0.08 mm per follicle per day.</p>
      <p>“Thin,” “typical,” and “dense” controls represent that some people grow hair faster, have more hair, or both.</p>
      <table aria-label="daily hair growth by setting">
        <tbody>
          <tr><th scope="row">thin</th><td>≈ ${production.sparse} m / day</td></tr>
          <tr><th scope="row">avg</th><td>≈ ${production.typical} m / day</td></tr>
          <tr><th scope="row">dense</th><td>≈ ${production.dense} m / day</td></tr>
        </tbody>
      </table>
      </div>
    </details>
      <div class="play-readouts hair-summary">
        <span id="hair-current-label">current<span> strand</span></span>
        <h1 class="play-length"><output aria-labelledby="hair-current-label" aria-live="off" data-hair-meter>0.0 mm</output></h1>
        <span class="hair-total">total <output aria-label="total grown" aria-live="off" data-hair-total>0.0 mm</output></span>
        <output aria-label="elapsed time" aria-live="off" data-hair-time>00:00</output>
      </div>
      <div class="hair-production">
        ${playChoice('hair density', 'density', densityNames, ['thin', 'avg', 'dense'], 1)}
        <div class="hair-rate" aria-live="polite" data-hair-daily></div>
      </div>
      <div class="play-actions">
        <div class="hair-picker hair-color-picker">
          <button type="button" class="play-action hair-color-toggle" aria-label="hair color" aria-expanded="false" aria-controls="hair-color-options"><span class="hair-color-dot"></span></button>
          <div class="hair-options" id="hair-color-options" inert>
            <div class="hair-option-list">
              ${hairColors.map(([color, name]) => `<button type="button" class="play-action hair-swatch" data-hair-color="${color}" aria-label="${name}" style="--swatch:${color}"><span class="hair-color-dot"></span></button>`).join('')}
              <button type="button" class="play-action hair-custom-color" aria-label="custom hair color" aria-haspopup="dialog">${icon('<circle cx="12" cy="12" r="10" /><path d="M8 12h8" /><path d="M12 8v8" />')}</button>
            </div>
          </div>
        </div>
        <div class="hair-picker hair-speed-picker">
          <button type="button" class="play-action hair-speed-toggle" aria-label="growth speed: 1x" aria-expanded="false" aria-controls="hair-speed-options">1x</button>
          <div class="hair-options" id="hair-speed-options" inert>
            <div class="hair-option-list">
              ${hairSpeeds.map((speed) => `<button type="button" class="play-action" data-hair-speed="${speed}" ${speed === 1 ? 'hidden' : ''}>${speed}x</button>`).join('')}
            </div>
          </div>
        </div>
        <button type="button" class="play-action hair-run" aria-label="pause" title="pause">${icon(playbackIcon('still', 'hair'))}</button>
        <button type="button" class="play-action hair-snip" aria-label="cut" title="cut">${icon(`<g class="hair-scissor-blade"><circle cx="6" cy="7" r="2.5" /><path d="m8 8.5 12 11" /></g><g class="hair-scissor-blade"><circle cx="6" cy="17" r="2.5" /><path d="M8 15.5 20 4.5" /></g>`)}</button>
        <button type="button" class="play-action hair-clear" aria-label="remove cut hair" title="remove cut hair" disabled>${icon('<path d="m13 11 6-8m-9 7 5 4-4 7-8-5 5-6a1.5 1.5 0 0 1 2 0Zm-5 7 4-5m-1 7 3-5m-5-2 8 5" />')}</button>
      </div>
    <dialog class="hair-color-dialog" aria-label="custom hair color">
      <form method="dialog">
        <div class="hair-color-field" tabindex="0" autofocus role="group" aria-label="saturation and brightness, use arrow keys"><span></span></div>
        <div class="hair-color-hue">
          <button type="button" class="play-action hair-eyedropper" aria-label="eyedropper" title="eyedropper">${icon('<path d="m13 5 6 6m-8-4 6 6m-5-5-7 7v4h4l7-7m-3-7 2-2a2.8 2.8 0 0 1 4 4l-2 2" />')}</button>
          <input type="range" min="0" max="359" step="any" aria-label="hue">
        </div>
        <div class="hair-color-confirm"><button value="cancel">cancel</button><button value="set">set</button></div>
      </form>
    </dialog>
    </div>
    <span class="play-status" role="status" aria-live="polite"></span>`;
  const canvas = element.querySelector('canvas');
  const navigation = document.querySelector('.bottom-nav');
  const scene = canvas.parentElement;
  const panel = element.querySelector('.play-panel');
  addSettingsLink(panel);
  const model = element.querySelector('.play-model');
  const modelCopy = model.querySelector('.play-model-copy');
  const header = element.querySelector('.play-header');
  const subtitle = header.querySelector('.play-subtitle');
  const summary = panel.querySelector('.hair-summary');
  const productionControls = panel.querySelector('.hair-production');
  const meter = element.querySelector('[data-hair-meter]');
  const total = element.querySelector('[data-hair-total]');
  const totalLine = panel.querySelector('.hair-total');
  const desktop = matchMedia('(min-width: 801px) and (not (pointer: coarse))');
  function updateTotalVisibility() {
    const hide = !desktop.matches && meter.textContent === total.textContent;
    if (totalLine.hidden !== hide) totalLine.hidden = hide;
  }
  function placeModel() {
    (desktop.matches ? header : scene).append(subtitle);
    (desktop.matches ? summary : productionControls).append(totalLine);
    totalLine.classList.toggle('hair-rate', !desktop.matches);
    updateTotalVisibility();
    (desktop.matches ? scene : model).append(modelCopy);
    if (desktop.matches) panel.prepend(model);
    else panel.append(model);
  }
  desktop.addEventListener('change', placeModel);
  placeModel();
  const ctx = canvas.getContext('2d');
  const world = new HairWorld(640, 520, { jar: true });
  const jar = element.querySelector('.hair-jar');
  const jarBody = jar.querySelector('.hair-jar-body');
  const jarDetails = jar.querySelector('.hair-jar-highlights');
  const bubbleOutlines = element.querySelector('.hair-jar-bubble-outlines');
  const topBubbleStroke = bubbleOutlines.querySelector('.hair-jar-bubble-top-stroke');
  const bottomBubbleStroke = bubbleOutlines.querySelector('.hair-jar-bubble-bottom-stroke');
  const timer = element.querySelector('[data-hair-time]');
  const density = element.querySelector('.play-choice');
  const daily = element.querySelector('[data-hair-daily]');
  const colorToggle = element.querySelector('.hair-color-toggle');
  const colorOptions = element.querySelector('#hair-color-options');
  const swatches = [...colorOptions.querySelectorAll('[data-hair-color]')];
  const speedToggle = element.querySelector('.hair-speed-toggle');
  const speedOptions = element.querySelector('#hair-speed-options');
  const speeds = [...speedOptions.querySelectorAll('[data-hair-speed]')];
  const clear = element.querySelector('.hair-clear');
  const status = element.querySelector('.play-status');
  let customColor = false;
  let active = false, visible = true, growing = true, frame, previous, lastReadout = 0;
  let suspended = false, scrollTimer;
  let elapsed = 0;
  function readout() {
    for (const [node, value] of [[meter, formatLength(world.sinceCutMm)], [timer, formatTime(elapsed)], [total, formatLength(world.totalMm)]]) {
      if (node.textContent !== value) node.textContent = value;
    }
    updateTotalVisibility();
    clear.disabled = !world.pieces.length;
  }
  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const besideControls = getComputedStyle(panel).position === 'absolute';
    const controlsEdge = besideControls ? panel.getBoundingClientRect().right - bounds.left + 24 : undefined;
    // Measure the scene in layout coordinates, independent of the page slide.
    // Preserve the phone jar proportions even with navigation in the header.
    const navBounds = navigation.getBoundingClientRect();
    const nav = besideControls ? {
      left: navBounds.left - bounds.left, right: navBounds.right - bounds.left,
      top: navBounds.top - bounds.top, bottom: navBounds.bottom - bounds.top,
    } : {
      left: 0, right: bounds.width, bottom: bounds.height,
      jarTop: header.getBoundingClientRect().bottom - bounds.top + 24,
      top: bounds.height + parseFloat(getComputedStyle(panel).marginTop),
    };
    const stackedInset = besideControls ? undefined
      : Math.max(0, 48 - (document.documentElement.clientWidth - bounds.width) / 2);
    const next = jarBounds(bounds.width, bounds.height, controlsEdge, nav, stackedInset);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(bounds.width * ratio), pixelHeight = Math.round(bounds.height * ratio);
    if (world.width !== bounds.width || world.height !== bounds.height
      || world.jar.width !== next.width || world.jar.left !== next.left || world.jar.height !== next.height) {
      world.resize(bounds.width, bounds.height, controlsEdge, nav, stackedInset);
    } else if (canvas.width === pixelWidth && canvas.height === pixelHeight) return;
    const { left, top, width, height } = world.jar;
    world.strand.points[0].x = world.rootX;
    const jarStyle = { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` };
    for (const [edge, value] of Object.entries(jarStyle)) scene.style.setProperty(`--hair-jar-${edge}`, value);
    scene.style.setProperty('--hair-jar-bottom', `${top + height}px`);
    Object.assign(jar.style, jarStyle);
    Object.assign(bubbleOutlines.style, jarStyle);
    jarBody.setAttribute('d', resizeJarPath(jarOutline, world.jar));
    jarDetails.setAttribute('d', resizeJarPath(jarBaseDetail, world.jar));
    bottomBubbleStroke.setAttribute('d', resizeJarPath(jarBottomBubble, world.jar));
    topBubbleStroke.setAttribute('d', resizeJarPath(jarTopBubble, world.jar));
    canvas.width = pixelWidth; canvas.height = pixelHeight;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint();
  }
  function drawStrand(strand) {
    const points = strand.points;
    ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const next = points[i + 1];
      ctx.quadraticCurveTo(points[i].x, points[i].y, (points[i].x + next.x) / 2, (points[i].y + next.y) / 2);
    }
    ctx.lineTo(points.at(-1).x, points.at(-1).y);
    ctx.strokeStyle = strand.color; ctx.lineWidth = 1.8; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke();
  }
  function paint() {
    ctx.clearRect(0, 0, world.width, world.height);
    for (const strand of world.pieces) drawStrand(strand);
    drawStrand(world.strand);
    if (!desktop.matches) return;
    ctx.strokeStyle = getComputedStyle(element).getPropertyValue('--play-ink').trim() || '#38271f';
    ctx.lineWidth = 1;
    ctx.globalAlpha = .5; ctx.font = '10px "IBM Plex Mono", monospace';
    const scaleLeft = world.jar.left + 6;
    const jarBottom = world.jar.top + world.jar.height;
    ctx.fillStyle = ctx.strokeStyle; ctx.fillText('1 cm', scaleLeft, jarBottom + 14);
    ctx.beginPath(); ctx.moveTo(scaleLeft + 38, jarBottom + 10); ctx.lineTo(scaleLeft + 88, jarBottom + 10); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function canRun() {
    return active && visible && growing && !document.hidden && !suspended && scrollTimer === undefined;
  }
  const mobileInterval = 1000 / 30;
  let nextPaint;
  function tick(now) {
    frame = undefined;
    if (!canRun()) { previous = undefined; return; }
    const mobile = !desktop.matches;
    if (mobile) {
      // Allow for rounded frame timestamps without drifting below 30 fps.
      if (previous === undefined || nextPaint === undefined) nextPaint = now;
      if (now + 1 < nextPaint) {
        frame = requestAnimationFrame(tick);
        return;
      }
      nextPaint += mobileInterval;
      if (nextPaint <= now) nextPaint = now + mobileInterval;
    } else nextPaint = undefined;
    const seconds = previous === undefined ? 0 : Math.max(0, (now - previous) / 1000);
    previous = now;
    if (seconds > 0) {
      elapsed += seconds * world.speed;
      world.advance(seconds, mobile);
    }
    paint();
    if (now - lastReadout > 100) { readout(); lastReadout = now; }
    frame = requestAnimationFrame(tick);
  }
  function schedule() {
    if (canRun() && frame === undefined) {
      previous = undefined;
      frame = requestAnimationFrame(tick);
    }
  }
  // Let Safari scroll the last painted frame without running the contact solver.
  function onScroll() {
    if (!active || desktop.matches || suspended) return;
    pause();
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      scrollTimer = undefined;
      schedule();
    }, 120);
  }
  function pause() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined; previous = undefined;
  }
  function updateRate() {
    daily.textContent = `≈ ${production[world.density]} m / day`;
  }
  selectChoice(density, 1);
  updateRate();
  density.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-density]');
    if (!choice || choice.dataset.density === world.density) return;
    world.density = choice.dataset.density;
    updateRate();
    selectChoice(density, densityNames.indexOf(world.density));
  });

  let openPicker;
  function closePicker(restoreFocus = false) {
    if (!openPicker) return;
    const { toggle, options } = openPicker;
    options.inert = true;
    toggle.setAttribute('aria-expanded', 'false');
    openPicker = undefined;
    if (restoreFocus) toggle.focus({ preventScroll: true });
  }
  for (const [toggle, options] of [[colorToggle, colorOptions], [speedToggle, speedOptions]]) {
    toggle.addEventListener('click', () => {
      const wasOpen = openPicker?.toggle === toggle;
      closePicker();
      if (wasOpen) return;
      toggle.setAttribute('aria-expanded', 'true');
      options.inert = false;
      openPicker = { toggle, options };
    });
  }
  document.addEventListener('pointerdown', (event) => {
    if (colorDialog.contains(event.target)) return;
    if (openPicker && !openPicker.toggle.parentElement.contains(event.target)) closePicker();
  });
  element.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !openPicker) return;
    event.preventDefault();
    event.stopPropagation();
    closePicker(true);
  });
  speedOptions.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-hair-speed]');
    if (!choice) return;
    world.speed = Number(choice.dataset.hairSpeed);
    speedToggle.textContent = `${world.speed}x`;
    speedToggle.setAttribute('aria-label', `growth speed: ${world.speed}x`);
    closePicker(true);
    for (const button of speeds) button.hidden = button === choice;
  });

  function colorize(color) {
    world.setColor(color);
    const selected = hairColors.find(([value]) => value === color);
    colorToggle.setAttribute('aria-label', `hair color: ${selected?.[1] ?? 'custom'}`);
    colorToggle.style.setProperty('--swatch', color);
    for (const button of swatches) button.hidden = button.dataset.hairColor === color;
    paint();
  }
  function chooseColor(color) {
    customColor = true;
    closePicker(true);
    colorize(color);
  }
  function syncThemeColor() {
    if (customColor) paint();
    else colorize(document.documentElement.dataset.theme === 'dark' ? '#d9bb78' : '#171413');
  }
  colorOptions.addEventListener('click', (event) => {
    const swatch = event.target.closest('[data-hair-color]');
    if (swatch) chooseColor(swatch.dataset.hairColor);
  });
  const colorDialog = element.querySelector('.hair-color-dialog');
  const colorPicker = bindHairColorPicker(colorDialog, (color) => {
    world.setColor(color);
    paint();
  }, (color, confirmed) => {
    if (confirmed) customColor = true;
    colorize(color);
    closePicker(active);
  });
  colorOptions.querySelector('.hair-custom-color').addEventListener('click', (event) => {
    colorPicker.open(world.color, desktop.matches ? event.currentTarget : null);
  });
  const snipButton = element.querySelector('.hair-snip');
  const blades = [...snipButton.querySelectorAll('.hair-scissor-blade')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function snip() {
    world.snip();
    readout();
    paint();
    status.textContent = 'The whole strand is released. A new hair starts at the top.';
    if (reduced.matches) return;
    blades.forEach((blade, index) => {
      for (const animation of blade.getAnimations()) animation.cancel();
      const close = index === 0 ? -28 : 28;
      blade.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${close}deg)`, offset: .45 }, { transform: 'rotate(0deg)' }],
        { duration: 260, easing: 'ease-in-out' });
    });
  }
  const runButton = element.querySelector('.hair-run');
  runButton.addEventListener('click', () => {
    growing = !growing;
    const action = growing ? 'pause' : 'grow';
    runButton.innerHTML = icon(playbackIcon(growing ? 'still' : 'play', 'hair'));
    runButton.setAttribute('aria-label', action);
    runButton.title = action;
    if (growing) schedule(); else pause();
    readout();
    status.textContent = growing ? 'Growing again.' : 'Paused.';
  });
  snipButton.addEventListener('click', snip);
  canvas.addEventListener('keydown', (event) => { if (event.key.toLowerCase() === 'x') { event.preventDefault(); snip(); } });
  clear.addEventListener('click', () => {
    clear.classList.toggle('is-swept');
    world.clear();
    readout();
    paint();
    status.textContent = 'Loose hair cleared.';
  });
  if (typeof ResizeObserver !== 'undefined') {
    let panelWidth;
    const observer = new ResizeObserver((entries) => {
      const panelEntry = entries.find((entry) => entry.target === panel);
      const panelResized = panelEntry && panelEntry.contentRect.width !== panelWidth;
      if (panelEntry) panelWidth = panelEntry.contentRect.width;
      if (panelResized || entries.some((entry) => entry.target === canvas || (entry.target === navigation && desktop.matches))) resize();
    });
    observer.observe(canvas);
    observer.observe(panel);
    observer.observe(navigation);
  }
  if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule(); else pause();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else schedule(); });
  document.addEventListener('portfolio-theme-change', syncThemeColor);
  syncThemeColor();
  readout();
  return {
    element, world,
    start(blocked = false) {
      active = true;
      visible = true;
      suspended = blocked;
      window.addEventListener('scroll', onScroll, { passive: true });
      resize();
      schedule();
    },
    setSuspended(blocked) {
      suspended = blocked;
      if (blocked) pause(); else schedule();
    },
    stop() {
      active = false;
      window.removeEventListener('scroll', onScroll);
      clearTimeout(scrollTimer);
      scrollTimer = undefined;
      pause();
      closePicker();
      colorPicker.cancel();
    },
  };
}
