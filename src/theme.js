const toggle = document.querySelector('.identity-controls > .theme-switch');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let manualOverride = false;

function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  toggle.setAttribute('aria-checked', String(dark));
  toggle.querySelector('.control-tooltip').textContent = dark ? 'dark mode' : 'light mode';
  // Refresh the browser tint alongside the body's explicit themed background.
  const previous = document.querySelector('meta[name="theme-color"]');
  const meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = dark ? '#202320' : '#f7ece2';
  if (previous) previous.replaceWith(meta);
  else document.head.append(meta);
  document.dispatchEvent(new Event('portfolio-theme-change'));
}

setTheme(systemTheme.matches);
systemTheme.addEventListener('change', (event) => {
  if (!manualOverride) setTheme(event.matches);
});
toggle.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  manualOverride = true;
  setTheme(dark);
});
