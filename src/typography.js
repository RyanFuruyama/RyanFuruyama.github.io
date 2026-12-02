import { typographyStorageKey as key, typographyDefaults as defaults, typographyMetrics as metrics, normalizeTypography, readTypography, exportTypography } from './typography-settings.js?v=2';
const systemDark = () => matchMedia('(prefers-color-scheme: dark)').matches;
const fresh = () => normalizeTypography(null, { dark: systemDark() });
let state;
try { state = readTypography(localStorage, { dark: systemDark() }); }
catch { state = fresh(); }
const $ = (selector) => document.querySelector(selector);
const styleSelect = $('#style');
for (const id of Object.keys(defaults)) styleSelect.add(new Option(id.replaceAll('-', ' '), id));
$('#metrics').innerHTML = Object.entries(metrics).map(([id, [label, min, max, step]]) => `<label for="${id}">${label}</label><div class="metric"><input type="range" id="${id}" min="${min}" max="${max}" step="${step}"><input type="number" id="${id}-number" aria-label="${label}" min="${min}" max="${max}" step="${step}"></div>`).join('');
const rules = document.createElement('style'); document.head.append(rules);
const css = () => exportTypography(state);
function apply() {
  // Only the fonts shipped with this portfolio are offered; Fraunces has
  // regular weight, while IBM Plex Mono includes real light and regular files.
  if (state.styles[styleSelect.value].font !== 'mono') state.styles[styleSelect.value].weight = 400;
  rules.textContent = css();
  document.documentElement.dataset.theme = state.theme;
  $('#theme').textContent = state.theme === 'dark' ? 'light mode' : 'dark mode';
  $('#width-value').textContent = `${state.width}px`;
  $('#preview').style.setProperty('--preview-width', `${state.preview}px`);
  if (state.preview === 'full') $('#preview').removeAttribute('data-width');
  else $('#preview').dataset.width = state.preview;
  try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* Optional persistence. */ }
}
function selectStyle(id) {
  styleSelect.value = id;
  const style = state.styles[id];
  $('#font').value = style.font;
  $('#weight').value = style.weight;
  $('#weight').disabled = style.font !== 'mono';
  for (const metric of Object.keys(metrics)) {
    $(`#${metric}`).value = style[metric]; $(`#${metric}-number`).value = style[metric];
  }
  document.querySelectorAll('.sample').forEach((sample) => sample.classList.toggle('selected', sample.dataset.style === id));
}
styleSelect.addEventListener('change', () => selectStyle(styleSelect.value));
document.querySelectorAll('.sample').forEach((sample) => sample.addEventListener('click', (event) => {
  if (event.target.closest('a')) return;
  selectStyle(sample.dataset.style);
}));
for (const [metric, [, min, max]] of Object.entries(metrics)) {
  for (const suffix of ['', '-number']) $(`#${metric}${suffix}`).addEventListener('input', (event) => {
    const value = event.target.valueAsNumber;
    if (!Number.isFinite(value) || value < min || value > max) return;
    state.styles[styleSelect.value][metric] = value;
    $(`#${metric}${suffix ? '' : '-number'}`).value = value;
    apply();
  });
}
for (const id of ['font', 'weight']) $(`#${id}`).addEventListener('change', (event) => {
  state.styles[styleSelect.value][id] = id === 'weight' ? Number(event.target.value) : event.target.value;
  apply(); selectStyle(styleSelect.value);
});
$('#width').value = state.width;
$('#width').addEventListener('input', (event) => { state.width = event.target.valueAsNumber; apply(); });
$('#preview-width').value = state.preview;
$('#preview-width').addEventListener('change', (event) => { state.preview = event.target.value; apply(); });
$('#theme').addEventListener('click', () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; apply(); });
$('#reset-style').addEventListener('click', () => { state.styles[styleSelect.value] = { ...defaults[styleSelect.value] }; apply(); selectStyle(styleSelect.value); });
$('#reset-all').addEventListener('click', () => { state = fresh(); $('#width').value = state.width; $('#preview-width').value = state.preview; apply(); selectStyle('h1'); });
$('#export').addEventListener('click', () => { $('#css-output').value = css(); $('#export-status').textContent = ''; $('#export-dialog').showModal(); });
$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(css()); $('#export-status').textContent = 'CSS copied.'; }
  catch { $('#css-output').focus(); $('#css-output').select(); $('#export-status').textContent = 'Select and copy the CSS above.'; }
});
$('#download').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([css()], { type: 'text/css' }));
  const link = document.createElement('a'); link.href = url; link.download = 'portfolio-typography.css'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
selectStyle('h1'); apply();
