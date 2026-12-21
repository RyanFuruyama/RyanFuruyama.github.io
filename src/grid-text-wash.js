// Cache the text-shaped wash separately, then composite it before the balls.
export function createGridTextWash(onInvalidate = () => {}) {
  const playTargets = [
    '.hair-jar', '.play-title', '.play-header [role="timer"]', '.play-subtitle', '.play-model summary',
    '.play-readouts > :not(.paint-progress)', '.paint-progress > *', '.play-choice button', '.hair-rate',
    '.paint-difficulty > span', '.paint-settings [data-balls]',
    '.play-panel .play-action',
  ].join(', ');
  const layer = document.createElement('canvas');
  const ink = layer.getContext('2d');
  const about = document.createElement('canvas');
  const wash = about.getContext('2d');
  let dirty = true, previousKey = '', previousHelp, aboutPosition;
  function washAbout(x, y, width, height, paper) {
    aboutPosition = [x, y];
    if (about.width !== Math.ceil(width)) about.width = Math.ceil(width);
    if (about.height !== Math.ceil(height)) about.height = Math.ceil(height);
    wash.clearRect(0, 0, about.width, about.height);
    wash.fillStyle = wash.shadowColor = paper;
    wash.shadowBlur = 6;
  }
  const invalidate = () => { dirty = true; onInvalidate(); };
  new MutationObserver((records) => {
    const affectsWash = records.some(({ target, type, addedNodes, removedNodes }) => {
      // Tabular digits keep the timer's wash the same size until the minute count gains a digit.
      if (type === 'childList' && target.matches('.metaball-painting [role="timer"]') &&
          addedNodes.length === 1 && removedNodes.length === 1 &&
          addedNodes[0].length === removedNodes[0].length) return false;
      const element = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement;
      return !element?.closest('.play-readouts output');
    });
    // The counters change continuously. If one changes the jar layout, the
    // jar's own style update still invalidates the wash.
    if (affectsWash) invalidate();
  }).observe(document.querySelector('main'), {
    subtree: true, childList: true, characterData: true,
    attributes: true, attributeFilter: ['hidden', 'class', 'style', 'open', 'inert'],
  });
  window.addEventListener('scroll', invalidate, { capture: true, passive: true });
  window.addEventListener('resize', invalidate);
  window.visualViewport?.addEventListener('resize', invalidate);
  for (const event of ['portfolio-view-change', 'portfolio-theme-change', 'portfolio-typography-change']) document.addEventListener(event, invalidate);
  document.fonts?.ready.then(invalidate);
  document.fonts?.addEventListener?.('loadingdone', invalidate);
  return (ctx, paper, width, height, offsetY, darkTheme, help) => {
    const key = `${width}|${height}|${paper}|${offsetY}`;
    if (key !== previousKey || help !== previousHelp) {
      previousKey = key;
      previousHelp = help;
      dirty = true;
    }
    if (dirty) {
      dirty = false;
      // Keep the backing store across scroll events and layout changes.
      if (layer.width !== Math.ceil(width)) layer.width = Math.ceil(width);
      if (layer.height !== Math.ceil(height)) layer.height = Math.ceil(height);
      ink.clearRect(0, 0, width, height);
      ink.fillStyle = paper; ink.shadowColor = paper;
      ink.shadowBlur = 6; ink.globalAlpha = 1;
      // Keep About opaque behind the text. Its own small bitmap clips the
      // wash to the visible jar when the copy scrolls inside hairtracker.
      aboutPosition = undefined;
      if (help) {
        const { x, y, widths, lineHeight } = help;
        washAbout(x - 12, y - 12, Math.max(...widths) + 24, widths.length * lineHeight + 24, paper);
        widths.forEach((w, i) => {
          if (w) wash.fillRect(8, 10 + i * lineHeight, w + 8, lineHeight + 4);
        });
      } else if (document.documentElement.classList.contains('play-detail')) {
        const copy = document.querySelector('.work-stage:not(.page-snapshot) .play-project:has(.play-model[open]) .play-model-copy:not(.paint-help)');
        if (copy) {
          const box = copy.getBoundingClientRect();
          washAbout(box.left, box.top - offsetY, box.width, box.height, paper);
          for (const block of copy.querySelectorAll('p, table')) {
            const rect = block.getBoundingClientRect();
            wash.fillRect(rect.left - box.left - 4, rect.top - box.top - 4, rect.width + 8, rect.height + 8);
          }
        }
      }
      const targets = document.documentElement.classList.contains('play-detail')
        ? `.text-wash, ${playTargets}` : '.text-wash';
      for (const text of document.querySelectorAll(targets)) {
        if (text.closest('[hidden], .page-snapshot, .hair-options[inert]')) continue;
        // Give control labels breathing room without resizing their hit areas.
        const pad = text.matches('.text-wash, .hair-jar') ? 0 : 4;
        // Inline getClientRects supplies one highlight for each wrapped line.
        for (const rect of text.getClientRects()) {
          if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > height || rect.right < 0 || rect.left > width) continue;
          ink.fillRect(rect.left - pad, rect.top - offsetY - pad, rect.width + 2 * pad, rect.height + 2 * pad);
        }
      }
    }
    ctx.save();
    ctx.globalAlpha = darkTheme ? .55 : .75;
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
    if (aboutPosition && about.width && about.height) ctx.drawImage(about, ...aboutPosition);
  };
}
