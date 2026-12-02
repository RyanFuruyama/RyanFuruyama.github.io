const download = document.querySelector('.resume-download');
const mobile = matchMedia('(max-width: 800px), (pointer: coarse)');
let resume;
let loading;
let sharing = false;
const shareButton = document.createElement('button');
shareButton.type = 'button';
shareButton.className = download.className;
shareButton.textContent = 'share résumé';
shareButton.hidden = true;
download.after(shareButton);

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
