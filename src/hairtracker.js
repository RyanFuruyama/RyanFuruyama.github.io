const production = { sparse: 74, typical: 228, dense: 430 }; // meters per day, supplied rough model
const pixelsPerMm = 5;
const segmentLength = 6;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const point = (x, y) => ({ x, y, vx: 0, vy: 0 });

export class HairWorld {
  constructor(width = 640, height = 520) {
    this.width = width;
    this.height = height;
    this.density = 'typical';
    this.color = '#2b201b';
    this.sinceCutMm = 0;
    this.totalMm = 0;
    this.pieces = [];
    this.strand = this.newStrand(8);
  }
  newStrand(segments = 1) {
    this.rootFraction = .25 + Math.random() * .5;
    const x = this.width * this.rootFraction;
    return {
      points: Array.from({ length: segments + 1 }, (_, i) => point(x + Math.sin(i * .45) * 2, -6 + i * segmentLength)),
      rests: Array(segments).fill(segmentLength), color: this.color,
    };
  }
  get rate() { return production[this.density] * 1000 / 86400; }
  resize(width, height) {
    const ratio = width / this.width;
    for (const strand of [this.strand, ...this.pieces]) {
      strand.sleeping = false; strand.quietTime = 0;
      for (const p of strand.points) {
        p.x *= ratio; p.vx = 0; p.vy = 0;
        p.y = Math.min(p.y, height - 30);
      }
    }
    this.width = width; this.height = height;
  }
  setColor(color) { this.color = color; this.strand.color = color; }
  grow(seconds) {
    const mm = this.rate * seconds;
    this.sinceCutMm += mm; this.totalMm += mm;
    const strand = this.strand;
    strand.rests[0] += mm * pixelsPerMm;
    // Feed material from the follicle, so new growth pushes the existing hair down.
    while (strand.rests[0] >= segmentLength * 2) {
      const a = strand.points[0], b = strand.points[1];
      const fraction = segmentLength / strand.rests[0];
      const p = point(a.x + (b.x - a.x) * fraction, a.y + (b.y - a.y) * fraction);
      strand.points.splice(1, 0, p);
      strand.rests[0] -= segmentLength;
      strand.rests.splice(1, 0, segmentLength);
    }
    // Preserve length while reducing resolution on exceptionally long sessions.
    if (strand.points.length > 900) {
      for (let i = strand.points.length - 2; i > 20; i -= 2) {
        strand.rests[i - 1] += strand.rests[i];
        strand.rests.splice(i, 1); strand.points.splice(i, 1);
      }
    }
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
    strand.sleeping = false; strand.quietTime = 0;
    for (const p of [...strand.points, ...tail.points]) { p.vx = 0; p.vy = 0; }
    this.pieces.push(tail);
    if (strand === this.strand) this.sinceCutMm = 0;
    return true;
  }
  snip() {
    const released = this.strand;
    released.sleeping = false; released.quietTime = 0;
    for (const p of released.points) { p.vx = 0; p.vy = 0; }
    this.pieces.push(released);
    this.strand = this.newStrand();
    this.sinceCutMm = 0;
    return true;
  }
  clear() { this.pieces = []; }
  advance(seconds) {
    this.grow(seconds);
    const simulationTime = Math.min(seconds, .067);
    const steps = Math.max(1, Math.ceil(simulationTime * 90));
    for (let i = 0; i < steps; i++) this.step(simulationTime / steps);
  }
  step(dt) {
    if (!dt) return;
    const root = this.strand.points[0], floor = this.height - 30;
    const strands = [this.strand, ...this.pieces];
    const particles = strands.flatMap((strand) => strand.points);
    const sleeping = new Set(this.pieces.filter((piece) => piece.sleeping).flatMap((piece) => piece.points));
    const inverseMass = (p) => p === root || sleeping.has(p) ? 0 : 1;
    const previous = particles.map((p) => ({ x: p.x, y: p.y }));
    for (const p of particles) {
      if (!inverseMass(p)) continue;
      p.x += p.vx * dt * Math.exp(-3 * dt);
      p.y += p.vy * dt * Math.exp(-3 * dt) + 700 * dt * dt;
    }
    const distanceConstraint = (a, b, rest, strength = 1) => {
      const dx = b.x - a.x, dy = b.y - a.y;
      const distance = Math.hypot(dx, dy) || .0001;
      const wa = inverseMass(a), wb = inverseMass(b);
      if (!wa && !wb) return;
      const correction = (distance - rest) / (wa + wb) * strength;
      a.x += dx / distance * correction * wa; a.y += dy / distance * correction * wa;
      b.x -= dx / distance * correction * wb; b.y -= dy / distance * correction * wb;
    };
    const boundaries = () => {
      root.x = this.width * this.rootFraction; root.y = -6;
      for (const p of particles) {
        if (!inverseMass(p)) continue;
        p.x = clamp(p.x, 3, this.width - 3); p.y = clamp(p.y, -12, floor);
      }
    };
    const contacts = () => {
      // Hash capsules, including their interiors. Contacts share displacement
      // between both strands rather than kicking just the incoming vertex.
      const cells = new Map(), cellSize = 12, gap = 3;
      for (const strand of strands) {
        for (let j = 0; j < strand.points.length - 1; j++) {
          const a = strand.points[j], b = strand.points[j + 1];
          const segment = { strand, j, a, b };
          for (let x = Math.floor((Math.min(a.x, b.x) - gap) / cellSize); x <= Math.floor((Math.max(a.x, b.x) + gap) / cellSize); x++) {
            for (let y = Math.floor((Math.min(a.y, b.y) - gap) / cellSize); y <= Math.floor((Math.max(a.y, b.y) + gap) / cellSize); y++) {
              const key = x + ',' + y;
              if (!cells.has(key)) cells.set(key, []);
              cells.get(key).push(segment);
            }
          }
        }
      }
      for (const strand of strands) {
        strand.points.forEach((p, i) => {
          for (const { strand: other, j, a, b } of cells.get(Math.floor(p.x / cellSize) + ',' + Math.floor(p.y / cellSize)) || []) {
            if (other === strand && Math.abs(i - j) <= 2) continue;
            const dx = b.x - a.x, dy = b.y - a.y;
            const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
            let nx = p.x - a.x - t * dx, ny = p.y - a.y - t * dy;
            const distance = Math.hypot(nx, ny);
            if (distance >= gap) continue;
            if (distance < .0001) { nx = -dy; ny = dx; }
            const norm = Math.hypot(nx, ny) || 1; nx /= norm; ny /= norm;
            const wp = inverseMass(p), wa = inverseMass(a), wb = inverseMass(b);
            const denominator = wp + wa * (1 - t) ** 2 + wb * t * t;
            if (!denominator) continue;
            const correction = (gap - distance) / denominator;
            p.x += nx * correction * wp; p.y += ny * correction * wp;
            a.x -= nx * correction * wa * (1 - t); a.y -= ny * correction * wa * (1 - t);
            b.x -= nx * correction * wb * t; b.y -= ny * correction * wb * t;
          }
        });
      }
    };
    for (let iteration = 0; iteration < 28; iteration++) {
      for (const strand of strands) {
        // A weak bending constraint supplies passive springiness, with no
        // animated target shape. Gravity is free to collapse unsupported loops.
        for (let i = 0; i < strand.points.length - 2; i++) {
          distanceConstraint(strand.points[i], strand.points[i + 2], (strand.rests[i] + strand.rests[i + 1]) * .98, .035);
        }
        for (let j = 0; j < strand.rests.length; j++) {
          const i = iteration % 2 ? strand.rests.length - 1 - j : j;
          distanceConstraint(strand.points[i], strand.points[i + 1], strand.rests[i]);
        }
      }
      boundaries();
      if (iteration % 2 === 1) { contacts(); boundaries(); }
    }
    particles.forEach((p, i) => {
      if (!inverseMass(p)) { p.vx = 0; p.vy = 0; return; }
      p.vx = clamp((p.x - previous[i].x) / dt, -180, 180);
      p.vy = clamp((p.y - previous[i].y) / dt, -240, 240);
      if (p.y >= floor - .05) { p.vy = Math.min(0, p.vy); p.vx *= .65; }
      if (Math.abs(p.vx) < .03) p.vx = 0;
      if (Math.abs(p.vy) < .03) p.vy = 0;
    });
    for (const piece of this.pieces) {
      const quiet = piece.points.every((p) => Math.hypot(p.vx, p.vy) < 1);
      const grounded = piece.points.some((p) => p.y >= floor - 3);
      piece.quietTime = quiet && grounded ? (piece.quietTime || 0) + dt : 0;
      if (piece.quietTime > .5) {
        piece.sleeping = true;
        for (const p of piece.points) { p.vx = 0; p.vy = 0; }
      }
    }
  }
}

export function createHairTracker() {
  const element = document.createElement('section');
  element.className = 'hairtracker';
  element.setAttribute('aria-label', 'hairtracker interactive toy');
  element.innerHTML = `
    <div class="hair-heading">
      <div><h2 class="hair-title" tabindex="-1">hairtracker</h2><p>a whole body, one strand.</p></div>
      <div class="hair-meter"><span>grown since last cut</span><output aria-live="off" data-hair-meter>0.0 mm</output></div>
    </div>
    <div class="hair-workspace">
      <div class="hair-scene">
        <canvas tabindex="0" aria-label="Growing hair strand. Use the cut button to snip it, or press X."></canvas>
        <p class="hair-hint">one strand, quietly growing.</p>
      </div>
      <div class="hair-settings">
        <label for="hair-density">hair production</label>
        <select id="hair-density"><option value="sparse">thin / sparse</option><option value="typical" selected>typical</option><option value="dense">dense / coarse</option></select>
        <p class="hair-rate"><span data-hair-rate>2.6 mm / second</span><span data-hair-daily>≈ 228 m / day</span></p>
        <span class="hair-control-label" id="hair-color-label">hair color</span>
        <div class="hair-colors" role="group" aria-labelledby="hair-color-label">
          ${[['#2b201b','espresso'],['#70432d','chestnut'],['#ae542e','copper'],['#d9bb78','blonde'],['#e0dbd1','silver']].map(([color, name], i) => `<button type="button" class="hair-swatch" data-hair-color="${color}" aria-label="${name}" aria-pressed="${i === 0}" style="--swatch:${color}"></button>`).join('')}
          <label class="hair-custom-color" title="custom hair color"><input type="color" value="#2b201b" aria-label="custom hair color"><span aria-hidden="true">+</span></label>
        </div>
        <button type="button" class="hair-run" aria-pressed="false">pause</button>
        <button type="button" class="hair-snip">cut</button>
        <button type="button" class="hair-clear" disabled>clear loose hair</button>
        <p class="hair-clippings" data-hair-clippings>no loose hairs yet</p>
      </div>
    </div>
    <details class="hair-model"><summary>about this little model</summary>
      <p>A deliberately rough model of total hair production across roughly five million follicles. The strand adds all that growth together, including the nearly invisible fuzz.</p>
      <p>Scalp hair grows around 0.35 mm per growing hair per day. With 80,000–120,000 scalp hairs and about 90% actively growing, that adds up to roughly 25–38 meters a day from the scalp alone.</p>
      <p>For the rest of the body, these scenarios assume an average of 0.01, 0.04, or 0.08 mm per follicle per day, including follicles between growth phases. “Thin,” “typical,” and “dense” describe this model’s production estimates, rather than medical categories.</p>
      <table><thead><tr><th>scenario</th><th>per day</th><th>one strand</th></tr></thead><tbody><tr><td>thin / sparse</td><td>~74 m</td><td>~0.9 mm/s</td></tr><tr><td>typical</td><td>~228 m</td><td>~2.6 mm/s</td></tr><tr><td>dense / coarse</td><td>~430 m</td><td>~5.0 mm/s</td></tr></tbody></table>
      <p>In the middle estimate, that is about 16 cm per minute. Growth runs while the toy is visible. Cutting the attached strand resets the counter; clearing loose hair leaves the growing strand alone.</p>
    </details><span class="hair-status" role="status" aria-live="polite"></span>`;
  const canvas = element.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const world = new HairWorld();
  const meter = element.querySelector('[data-hair-meter]');
  const rate = element.querySelector('[data-hair-rate]');
  const daily = element.querySelector('[data-hair-daily]');
  const clear = element.querySelector('.hair-clear');
  const clippings = element.querySelector('[data-hair-clippings]');
  const status = element.querySelector('.hair-status');
  let active = false, visible = true, growing = true, frame, previous, lastReadout = 0;
  function readout() {
    const mm = world.sinceCutMm;
    meter.textContent = mm < 10 ? `${mm.toFixed(1)} mm` : mm < 1000 ? `${(mm / 10).toFixed(1)} cm` : `${(mm / 1000).toFixed(2)} m`;
    rate.textContent = `${world.rate.toFixed(1)} mm / second`;
    daily.textContent = `≈ ${production[world.density]} m / day`;
    clear.disabled = !world.pieces.length;
    clippings.textContent = world.pieces.length ? `${world.pieces.length} loose ${world.pieces.length === 1 ? 'piece' : 'pieces'}` : 'no loose hairs yet';
  }
  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    if (world.width !== bounds.width || world.height !== bounds.height) world.resize(bounds.width, bounds.height);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * ratio); canvas.height = Math.round(bounds.height * ratio);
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
    ctx.strokeStyle = getComputedStyle(element).getPropertyValue('--hair-ink').trim() || '#38271f';
    ctx.globalAlpha = .2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(16, world.height - 29); ctx.lineTo(world.width - 16, world.height - 29); ctx.stroke();
    ctx.globalAlpha = .5; ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.fillStyle = ctx.strokeStyle; ctx.fillText('1 cm', 18, world.height - 8);
    ctx.beginPath(); ctx.moveTo(56, world.height - 12); ctx.lineTo(106, world.height - 12); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function tick(now) {
    frame = undefined;
    if (!active || !visible || !growing || document.hidden) { previous = undefined; return; }
    const seconds = previous === undefined ? 0 : Math.max(0, (now - previous) / 1000);
    previous = now;
    if (seconds > 0) world.advance(seconds);
    paint();
    if (now - lastReadout > 100) { readout(); lastReadout = now; }
    frame = requestAnimationFrame(tick);
  }
  function schedule() { if (active && visible && growing && !document.hidden && frame === undefined) { previous = undefined; frame = requestAnimationFrame(tick); } }
  function pause() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined; previous = undefined;
  }
  element.querySelector('#hair-density').addEventListener('change', (event) => { world.density = event.target.value; readout(); });
  function colorize(color) {
    world.setColor(color);
    element.querySelectorAll('[data-hair-color]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.hairColor === color)));
    element.querySelector('input[type="color"]').value = color;
    paint();
  }
  element.querySelectorAll('[data-hair-color]').forEach((button) => button.addEventListener('click', () => colorize(button.dataset.hairColor)));
  element.querySelector('input[type="color"]').addEventListener('input', (event) => colorize(event.target.value));
  const snip = () => { world.snip(); readout(); paint(); status.textContent = 'The whole strand is released. A new hair starts at the top.'; };
  const runButton = element.querySelector('.hair-run');
  runButton.addEventListener('click', () => {
    growing = !growing;
    runButton.textContent = growing ? 'pause' : 'grow';
    runButton.setAttribute('aria-pressed', String(!growing));
    if (growing) schedule(); else pause();
    status.textContent = growing ? 'Growing again.' : 'Paused.';
  });
  element.querySelector('.hair-snip').addEventListener('click', snip);
  canvas.addEventListener('keydown', (event) => { if (event.key.toLowerCase() === 'x') { event.preventDefault(); snip(); } });
  clear.addEventListener('click', () => { world.clear(); readout(); paint(); status.textContent = 'Loose hair cleared.'; });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(canvas);
  if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule(); else pause();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else schedule(); });
  document.addEventListener('portfolio-theme-change', paint);
  readout();
  return {
    element, world,
    start() { active = true; visible = true; resize(); schedule(); },
    stop() { active = false; pause(); },
  };
}
