// Linearize once, then compare the composited background with the site's inks.
const linear = Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
});
export function luminance(r, g, b) {
  return .2126 * linear[r] + .7152 * linear[g] + .0722 * linear[b];
}
const dark = [14, 27, 17], light = [251, 234, 223];
const inks = [null, dark, light, [0, 0, 0], [255, 255, 255]];
const levels = inks.map(rgb => rgb && luminance(...rgb));
const secondary = [luminance(101, 92, 84), luminance(179, 170, 157)];
function ratio(a, b) {
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
}

// Zero keeps the existing hierarchy. Use black or white only in the midtones
// where neither of the two theme colors reaches 4.5:1.
export function inkIndex(background, darkTheme) {
  if (ratio(background, secondary[+darkTheme]) >= 4.5 &&
      (darkTheme ? background < secondary[1] : background > secondary[0])) return 0;
  const preferred = ratio(background, levels[1]) >= ratio(background, levels[2]) ? 1 : 2;
  if (ratio(background, levels[preferred]) >= 4.5) return preferred;
  return ratio(background, 0) > ratio(background, 1) ? 3 : 4;
}

const text = [
  '.text-wash', '.play-title', '.play-subtitle', '.play-readouts > :not(.play-length)', '.play-length output', '.hair-rate',
  '.play-model-copy p', '.play-model-copy th', '.play-model-copy td',
  '.control-tooltip', '.count-dial', '.noise-value', '.play-choice button[aria-pressed=false]',
].join(',');
const controls = [
  '.control-icon', '.switch-track', '.theme-switch > svg', '.project-back',
  '.project-menu-toggle', '.mobile-header-name', '.play-action:not(.hair-color-toggle)', '.hair-color-picker', '.play-model:not([open]) summary',
  '.play-settings-link', '.identity-letter',
].join(',');

export function createContrastInk(canvas, getBounds) {
  if (!CSS.supports("background-clip: text") && !CSS.supports("-webkit-background-clip: text")) return () => {};
  const map = document.createElement('canvas');
  const ctx = map.getContext('2d', { willReadFrequently: true });
  const root = document.documentElement;
  const forced = matchMedia('(forced-colors: active)');
  const applied = new Set();
  let pixels, bounds, dirty = true, needsSample = true, url;
  const invalidate = () => { dirty = true; };
  const resample = () => { needsSample = dirty = true; };
  forced.addEventListener('change', resample);
  window.addEventListener('scroll', invalidate, { capture: true, passive: true });
  window.addEventListener('resize', resample);
  document.addEventListener('portfolio-view-change', invalidate);
  document.addEventListener('portfolio-typography-change', invalidate);
  document.addEventListener('portfolio-theme-change', resample);
  document.addEventListener('portfolio-ball-options-change', resample);
  document.fonts.addEventListener('loadingdone', invalidate);
  new ResizeObserver(invalidate).observe(document.querySelector('.work-stage'));
  new MutationObserver(invalidate).observe(document.querySelector('main'), {
    subtree: true, attributes: true, attributeFilter: ['open', 'aria-pressed', 'aria-expanded', 'hidden'],
  });

  function clearInk() {
    for (const node of applied) {
      node.removeAttribute('data-ink');
      node.style.removeProperty('--ink-position');
    }
    applied.clear();
    root.style.removeProperty('--ink-map');
    root.style.removeProperty('--ink-size');
    pixels = url = undefined;
  }

  function sample(width, height, darkTheme) {
    // Once per settled arrangement. Average out the fine animated grain so it
    // doesn't switch the ink back and forth or require per-frame readbacks.
    bounds = getBounds();
    if (!bounds) { clearInk(); return; }
    const { x, y, w, h } = bounds;
    const step = Math.max(3, Math.sqrt(w * h / 150000));
    map.width = Math.ceil(w / step);
    map.height = Math.ceil(h / step);
    const dx = canvas.width / width, dy = canvas.height / height;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, x * dx, y * dy, w * dx, h * dy, 0, 0, map.width, map.height);
    const image = ctx.getImageData(0, 0, map.width, map.height);
    const data = image.data;
    const stride = map.width;
    pixels = new Uint8Array(stride * map.height);
    const brightness = new Float32Array(pixels.length);
    for (let i = 0; i < pixels.length; i++) {
      const j = 4 * i;
      brightness[i] = luminance(data[j], data[j + 1], data[j + 2]);
    }
    let changed = false;
    for (let i = 0; i < pixels.length; i++) {
      const j = 4 * i;
      // Reject isolated grain and grid marks without blurring the ball edge.
      let level = brightness[i];
      if (i >= stride && i < pixels.length - stride && i % stride && (i + 1) % stride) {
        const a = brightness[i - 1], b = brightness[i + 1];
        const c = brightness[i - stride], d = brightness[i + stride];
        const low = Math.max(Math.min(a, b), Math.min(c, d));
        const high = Math.min(Math.max(a, b), Math.max(c, d));
        level = Math.max(Math.min(low, high), Math.min(level, Math.max(low, high)));
      }
      const index = inkIndex(level, darkTheme);
      pixels[i] = index;
      if (!index) { data[j + 3] = 0; continue; }
      changed = true;
      data.set(inks[index], j);
    }
    url = undefined;
    if (!changed) { clearInk(); return; }
    ctx.putImageData(image, 0, 0);
  }

  function align() {
    const { x: offsetX, y: offsetY, w: width, h: height } = bounds;
    const rect = canvas.getBoundingClientRect();
    const left = rect.left + offsetX, top = rect.top + offsetY;
    const sx = map.width / width, sy = map.height / height;
    const updates = new Map();
    const candidates = new Set();
    for (const node of document.querySelectorAll(text + ',' + controls)) {
      if (node.closest('[hidden], .page-snapshot, .project-menu-surface, .hair-options, .hair-color-dialog, .menu-open .mobile-header, .hair-picker:has([aria-expanded=true])')) continue;
      if (node.matches('.text-wash') && node.querySelector('.identity-letter')) continue;
      // For wrapped prose, align a single image across the entire paragraph.
      candidates.add(node.matches('.text-wash:only-child') ? node.parentElement : node);
    }
    for (const node of candidates) {
      const r = node.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
      const x = Math.max(0, Math.floor((r.left - left) * sx));
      const y = Math.max(0, Math.floor((r.top - top) * sy));
      const right = Math.min(map.width, Math.ceil((r.right - left) * sx));
      const bottom = Math.min(map.height, Math.ceil((r.bottom - top) * sy));
      if (x >= right || y >= bottom) continue;
      if (node.matches(controls)) {
        const cx = Math.floor((r.left + r.width / 2 - left) * sx);
        const cy = Math.floor((r.top + r.height / 2 - top) * sy);
        if (cx < 0 || cy < 0 || cx >= map.width || cy >= map.height) continue;
        const index = pixels[cy * map.width + cx];
        if (index) updates.set(node, String(index));
        continue;
      }
      for (let row = y; row < bottom; row++) {
        if (pixels.subarray(row * map.width + x, row * map.width + right).some(Boolean)) {
          updates.set(node, `${left - r.left}px ${top - r.top}px`);
          break;
        }
      }
    }
    for (const node of applied) {
      if (updates.has(node)) continue;
      node.removeAttribute('data-ink');
      node.style.removeProperty('--ink-position');
      applied.delete(node);
    }
    for (const [node, value] of updates) {
      const label = value.endsWith('px');
      if (label) {
        if (!url) {
          url = map.toDataURL();
          root.style.setProperty('--ink-map', `url("${url}")`);
          root.style.setProperty('--ink-size', `${width}px ${height}px`);
        }
        if (node.style.getPropertyValue('--ink-position') !== value) node.style.setProperty('--ink-position', value);
      }
      node.dataset.ink = label ? 'map' : value;
      applied.add(node);
    }
  }

  return (enabled, moving, width, height, darkTheme) => {
    if (!enabled || forced.matches || root.classList.contains('is-navigating')) {
      if (pixels) clearInk();
      resample();
      return;
    }
    if (moving) {
      resample();
      return;
    }
    if (!dirty) return;
    dirty = false;
    if (needsSample) {
      sample(width, height, darkTheme);
      needsSample = false;
    }
    if (pixels) align();
  };
}
