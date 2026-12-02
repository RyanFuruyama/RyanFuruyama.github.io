// One schema for the editor, saved settings, CSS export, and live site overrides.
export const typographyStorageKey = 'portfolio-typography-v1';
export const typographyFonts = Object.freeze({
  mono: "'IBM Plex Mono', monospace",
  display: "'Fraunces', Georgia, serif",
  sans: 'system-ui, sans-serif',
  serif: 'Georgia, serif',
});
export const typographyDefaults = Object.freeze({
  h1: { font: 'display', size: 80, line: 1.15, tracking: -.035, weight: 400, spacing: 24 },
  h2: { font: 'mono', size: 32, line: 1.3, tracking: -.015, weight: 400, spacing: 24 },
  h3: { font: 'mono', size: 24, line: 1.4, tracking: -.02, weight: 400, spacing: 20 },
  h4: { font: 'mono', size: 18, line: 1.45, tracking: 0, weight: 400, spacing: 16 },
  'body-large': { font: 'mono', size: 20, line: 1.6, tracking: 0, weight: 300, spacing: 24 },
  'body-med': { font: 'mono', size: 16, line: 1.65, tracking: 0, weight: 300, spacing: 24 },
  'body-small': { font: 'mono', size: 14, line: 1.65, tracking: 0, weight: 300, spacing: 20 },
  caption: { font: 'mono', size: 12, line: 1.6, tracking: 0, weight: 400, spacing: 16 },
});
export const typographyMetrics = Object.freeze({
  size: ['size · px', 8, 100, 1],
  line: ['line height', .8, 2.5, .05],
  tracking: ['letter spacing · em', -.1, .2, .005],
  spacing: ['space below · px', 0, 80, 1],
});
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export function normalizeTypeStyle(candidate, fallback) {
  const style = { ...fallback };
  if (!candidate || typeof candidate !== 'object') return style;
  if (Object.hasOwn(typographyFonts, candidate.font)) style.font = candidate.font;
  for (const [name, [, min, max]] of Object.entries(typographyMetrics)) {
    if (Number.isFinite(candidate[name])) style[name] = clamp(candidate[name], min, max);
  }
  if ([300, 400].includes(candidate.weight)) style.weight = candidate.weight;
  // Only the mono family ships both weights. Don't synthesize a light Fraunces.
  if (style.font !== 'mono') style.weight = 400;
  return style;
}
export function normalizeTypography(saved, { dark = false } = {}) {
  const input = saved && typeof saved === 'object' ? saved : {};
  const styles = Object.fromEntries(Object.entries(typographyDefaults).map(([id, fallback]) =>
    [id, normalizeTypeStyle(input.styles?.[id], fallback)]));
  return {
    styles,
    width: Number.isFinite(input.width) ? clamp(input.width, 280, 1000) : 720,
    theme: ['light', 'dark'].includes(input.theme) ? input.theme : dark ? 'dark' : 'light',
    preview: ['full', '390', '768'].includes(input.preview) ? input.preview : 'full',
  };
}
export function readTypography(storage, options) {
  try { return normalizeTypography(JSON.parse(storage.getItem(typographyStorageKey)), options); }
  catch { return normalizeTypography(null, options); }
}
export function typeDeclarations(style, { important = false } = {}) {
  const suffix = important ? ' !important' : '';
  return `font-family: ${typographyFonts[style.font]}${suffix}; font-size: ${style.size}px${suffix}; line-height: ${style.line}${suffix}; letter-spacing: ${style.tracking}em${suffix}; font-weight: ${style.weight}${suffix};`;
}
export function exportTypography(state) {
  const { styles, width } = normalizeTypography(state);
  const selectorFor = (id) => id === 'caption' ? 'figcaption' : id.startsWith('body-') ? `.${id}` : id;
  return ':root {\n' + Object.entries(styles).map(([id, value]) =>
    `  --type-${id}-font: ${typographyFonts[value.font]};\n  --type-${id}-size: ${value.size}px;\n  --type-${id}-line: ${value.line};\n  --type-${id}-tracking: ${value.tracking}em;\n  --type-${id}-weight: ${value.weight};\n  --type-${id}-spacing: ${value.spacing}px;`).join('\n\n') +
    `\n  --reading-width: ${width}px;\n}\n\n` + Object.keys(styles).map((id) => `article ${selectorFor(id)} {\n  font-family: var(--type-${id}-font);\n  font-size: var(--type-${id}-size);\n  line-height: var(--type-${id}-line);\n  letter-spacing: var(--type-${id}-tracking);\n  font-weight: var(--type-${id}-weight);\n  margin-top: 0;\n  margin-bottom: var(--type-${id}-spacing);\n}`).join('\n\n');
}
