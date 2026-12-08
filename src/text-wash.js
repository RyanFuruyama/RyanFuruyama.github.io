// Inline decoration follows the text's line boxes rather than making a panel.
const targets = [
  '.identity-copy h3 .home-link', '.identity-copy > p', '.about-copy p',
  '.resume-role p', '.resume-role h3', '.resume-heading h2',
  '.section-label', '.work-intro', '.bits-hint', '.work-caption', '.work-caption-name', '.work-detail', '.project-title',
  '.project-hero-caption', '.case-section :is(h3, h4, p, li)', ':is(.case-gallery, .case-carousel) figcaption', '.case-carousel-title',
].join(', ');
const root = document.querySelector('main');
function washText() {
  for (const element of root.querySelectorAll(targets)) {
    if (element.classList.contains('work-caption')) {
      // Captions also contain a block-level detail label; keep its layout intact.
      for (const node of [...element.childNodes]) {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
        const wash = document.createElement('span'); wash.className = 'text-wash';
        node.replaceWith(wash); wash.append(node);
      }
    } else if (!element.querySelector(':scope > .text-wash') && element.textContent.trim()) {
      const wash = document.createElement('span'); wash.className = 'text-wash';
      wash.append(...element.childNodes); element.append(wash);
    }
  }
}
washText();
// Project titles change with navigation; preserve real, selectable text and links.
new MutationObserver(washText).observe(root, { childList: true, characterData: true, subtree: true });
