// Cache the text-shaped wash separately, then composite it before the balls.
export function createGridTextWash(onInvalidate = () => {}) {
  const layer = document.createElement('canvas');
  const ink = layer.getContext('2d');
  let dirty = true, previousKey = '';
  const invalidate = () => { dirty = true; onInvalidate(); };
  new MutationObserver(invalidate).observe(document.querySelector('main'), {
    subtree: true, childList: true, characterData: true,
    attributes: true, attributeFilter: ['hidden', 'class', 'style'],
  });
  window.addEventListener('scroll', invalidate, { capture: true, passive: true });
  window.addEventListener('resize', invalidate);
  window.visualViewport?.addEventListener('resize', invalidate);
  for (const event of ['portfolio-view-change', 'portfolio-theme-change', 'portfolio-typography-change']) document.addEventListener(event, invalidate);
  document.fonts?.ready.then(invalidate);
  document.fonts?.addEventListener?.('loadingdone', invalidate);
  return (ctx, dark, width, height, offsetY = 0) => {
    const key = `${width}|${height}|${dark}|${offsetY}`;
    if (key !== previousKey) { previousKey = key; dirty = true; }
    if (dirty) {
      dirty = false;
      layer.width = Math.ceil(width); layer.height = Math.ceil(height);
      ink.clearRect(0, 0, width, height);
      const paper = dark ? '#202320' : '#f7ece2';
      ink.fillStyle = paper; ink.shadowColor = paper;
      ink.shadowBlur = 6; ink.globalAlpha = 1;
      for (const text of document.querySelectorAll('.text-wash')) {
        if (text.closest('[hidden], .page-snapshot')) continue;
        // Inline getClientRects supplies one highlight for each wrapped line.
        for (const rect of text.getClientRects()) {
          if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > height || rect.right < 0 || rect.left > width) continue;
          ink.fillRect(rect.left, rect.top - offsetY, rect.width, rect.height);
        }
      }
    }
    ctx.save();
    ctx.globalAlpha = .55;
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  };
}
