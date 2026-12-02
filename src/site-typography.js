// Shared with the typography playground through same-origin local storage.
// These are browser-local design settings, not a published site-wide preset.
import { typographyStorageKey as key, normalizeTypography, typeDeclarations } from './typography-settings.js?v=1';
const targets = {
  h1: 'h1',
  h2: 'h2, .project-title',
  h3: 'h3, .mobile-header-name',
  h4: 'h4',
  'body-large': '.body-large, .case-section .case-headline',
  'body-med': 'p, .body-med, .about-copy, .case-section p, .resume-role p',
  'body-small': '.body-small, .section-label, .work-caption, .identity-copy p, .resume-role .resume-job-title, .resume-role .resume-dates, .case-section .case-meta, button, select, input, summary, label',
  caption: 'figcaption, .case-gallery figcaption, .work-detail, .control-tooltip, .hair-hint, .hair-clippings, .hair-rate',
};
const sheet = document.createElement('style'); sheet.id = 'site-typography'; document.head.append(sheet);
function update() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { saved = null; }
  if (!saved?.styles || typeof saved.styles !== 'object') { sheet.textContent = ''; document.dispatchEvent(new Event('portfolio-typography-change')); return; }
  saved = normalizeTypography(saved);
  let css = '';
  // More specific mappings follow broad semantic defaults, so caption and
  // supporting text keep their own sizes even inside paragraphs or controls.
  for (const [id, selectors] of Object.entries(targets)) {
    const value = saved.styles[id];
    const selector = selectors.split(',').map((selector) => `body:not(.typography-playground) ${selector.trim()}`).join(',\n');
    css += `${selector} { ${typeDeclarations(value, { important: true })} }\n`;
    // Header links share heading type, but must not inherit article spacing.
    const content = selectors.split(',').filter((selector) => !/button|select|input|label|summary|identity|mobile-header-name|tooltip|hair-/.test(selector));
    if (content.length) css += content.map((selector) => `body:not(.typography-playground) ${selector.trim()}`).join(',') + ` { margin-bottom: ${value.spacing}px; }\n`;
  }
  const width = Number(saved.width);
  if (Number.isFinite(width)) css += `body:not(.typography-playground) .case-section p, body:not(.typography-playground) .about-copy { max-width: ${width}px; }`;
  // Keep native inputs large enough to avoid focus zoom on mobile.
  const small = saved.styles['body-small'];
  if (small && Number.isFinite(small.size)) css += `@media(max-width:800px) { body:not(.typography-playground) input, body:not(.typography-playground) select { font-size: max(16px, ${small.size}px) !important; } }`;
  css += `body .identity h3, body .mobile-header-name, body:not(.typography-playground) .identity-copy p { margin: 0; }
    body main:not([data-view='home']) .identity h3 { font-size: clamp(14px, 1.25vw, 16px) !important; line-height: 24px !important; letter-spacing: -.025em !important; }
    body main:not([data-view='home']) .mobile-header-name { font-size: 14px !important; line-height: 24px !important; letter-spacing: -.025em !important; }`;

  sheet.textContent = css;
  document.dispatchEvent(new Event('portfolio-typography-change'));
}
update();
window.addEventListener('storage', (event) => { if (event.key === key || event.key === null) update(); });
window.addEventListener('pageshow', update);
