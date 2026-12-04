const toggle = document.querySelector('.identity-controls > .theme-switch');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const mobile = matchMedia('(max-width: 800px), (pointer: coarse)');
let manualOverride = false;

function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  toggle.setAttribute('aria-checked', String(dark));
  toggle.querySelector('.control-tooltip').textContent = dark ? 'dark mode' : 'light mode';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#202320' : '#f7ece2';
  document.dispatchEvent(new Event('portfolio-theme-change'));
}

function applyDefaultTheme() {
  if (!manualOverride) setTheme(mobile.matches || systemTheme.matches);
}
applyDefaultTheme();
systemTheme.addEventListener('change', applyDefaultTheme);
mobile.addEventListener('change', applyDefaultTheme);
toggle.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  manualOverride = true;
  setTheme(dark);
});
