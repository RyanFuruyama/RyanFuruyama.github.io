import { scheduleFrame } from './schedule.js?v=1';

const download = document.querySelector('.resume-download');
const stage = download.closest('.work-stage');
const themeSwitch = document.querySelector('.identity-controls > .theme-switch');
const mobile = matchMedia('(max-width: 800px), (pointer: coarse)');
let resume;
let loading;
let sharing = false;
const shareButton = document.createElement('button');
shareButton.type = 'button';
shareButton.className = download.className;
shareButton.textContent = 'get résumé';
shareButton.hidden = true;
download.after(shareButton);

const updateDownloadVisibility = scheduleFrame(() => {
  let opacity = 1;
  if (!mobile.matches && document.documentElement.dataset.view === 'about') {
    const button = download.getBoundingClientRect();
    const toggle = themeSwitch.getBoundingClientRect();
    if (button.left < toggle.right && button.right > toggle.left) {
      // Fade over the last 24px before the button reaches the toggle.
      opacity = Math.min(1, Math.max(0, (button.top - toggle.bottom) / 24));
    }
  }
  download.style.setProperty('--resume-download-opacity', opacity);
  download.classList.toggle('is-hidden-by-theme', opacity === 0);
});

stage.addEventListener('scroll', updateDownloadVisibility, { passive: true });
window.addEventListener('resize', updateDownloadVisibility);
mobile.addEventListener('change', updateDownloadVisibility);
document.addEventListener('portfolio-view-change', updateDownloadVisibility);
document.addEventListener('portfolio-typography-change', updateDownloadVisibility);
document.fonts.ready.then(updateDownloadVisibility);

function supportsFileSharing() {
  if (!window.isSecureContext || !navigator.share || !navigator.canShare) return false;
  try {
    return navigator.canShare({ files: [new File([''], download.download, { type: 'application/pdf' })] });
  } catch { return false; }
}

async function updateResumeAction() {
  const available = mobile.matches && supportsFileSharing();
  if (available && !resume && !loading) {
    // Load ahead of the tap: awaiting a fetch inside the click handler can
    // expire the user activation Safari requires for the native share sheet.
    loading = fetch(download.href).then(async (response) => {
      if (!response.ok) throw new Error('Résumé unavailable');
      const blob = await response.blob();
      const file = new File([blob], download.download, { type: 'application/pdf' });
      if (navigator.canShare({ files: [file] })) resume = file;
    }).catch(() => {}).finally(() => { loading = undefined; });
    await loading;
  }
  const canShare = mobile.matches && supportsFileSharing() && Boolean(resume);
  download.hidden = canShare;
  shareButton.hidden = !canShare;
}

shareButton.addEventListener('click', async () => {
  if (sharing || !resume) return;
  sharing = true;
  shareButton.setAttribute('aria-busy', 'true');
  try {
    await navigator.share({ files: [resume], title: 'Ryan Furuyama résumé' });
  } catch (error) {
    // Dismissing the sheet should do nothing. Other failures restore the
    // ordinary download so the PDF remains accessible.
    if (error.name !== 'AbortError') {
      shareButton.hidden = true;
      download.hidden = false;
      download.focus({ preventScroll: true });
    }
  } finally {
    sharing = false;
    shareButton.removeAttribute('aria-busy');
  }
});
mobile.addEventListener('change', updateResumeAction);
updateResumeAction();
