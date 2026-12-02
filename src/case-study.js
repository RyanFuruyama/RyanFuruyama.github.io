import { mediaQueries } from './media-assets.js?v=5';

export function renderCaseStudyContent(content, title, study, media) {
  let panel;
  const copyPanel = () => {
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'case-copy-panel';
      content.append(panel);
    }
    return panel;
  };
  copyPanel().append(title);
  if (!study) return;
  let section;
  let gallery;
  for (const block of study.blocks) {
    if (block.type === 'embed') {
      const frame = document.createElement('iframe');
      frame.className = 'case-video';
      frame.src = block.src;
      frame.title = block.title;
      frame.loading = 'lazy';
      frame.allow = 'fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      content.append(frame);
      section = gallery = panel = null;
      continue;
    }
    if (block.type === 'image') {
      panel = null;
      if (!gallery) {
        gallery = document.createElement('div');
        gallery.className = 'case-gallery';
        content.append(gallery);
      }
      const figure = document.createElement('figure');
      figure.className = block.height > block.width * 1.4 ? 'case-portrait' : 'case-landscape';
      const image = media.image({ ...block,
        sizes: block.height > block.width * 1.4 ? '(max-width: 600px) 43vw, 360px' : '(max-width: 600px) 90vw, 1100px',
      }, { largest: true });
      if (block.background) {
        image.style.background = block.background;
        image.style.padding = '16px';
      }
      if (block.video) {
        const video = media.video({ ...block, poster: image.src, alt: block.alt + ' walkthrough' },
          { small: matchMedia(mediaQueries.nativeScroll).matches });
        figure.append(video);
      } else figure.append(image);
      if (block.caption) {
        const caption = document.createElement('figcaption');
        const label = document.createElement('span');
        label.textContent = block.caption;
        caption.append(label);
        figure.append(caption);
      }
      gallery.append(figure);
      section = null;
      continue;
    }
    gallery = null;
    if (!section || block.type === 'heading' || block.type === 'headline') {
      section = document.createElement('section');
      section.className = 'case-section';
      copyPanel().append(section);
    }
    if (block.type === 'list') {
      const list = document.createElement('ol');
      list.className = 'case-list body-med';
      for (const text of block.items) {
        const item = document.createElement('li');
        item.textContent = text;
        list.append(item);
      }
      section.append(list);
      continue;
    }
    const element = document.createElement(block.type === 'headline' ? 'p' : block.type === 'heading' ? 'h3' : block.type === 'subheading' ? 'h4' : 'p');
    element.textContent = block.text;
    if (block.type === 'headline') element.className = 'case-headline';
    if (block.type === 'heading' && block.text.includes('—')) {
      element.className = 'case-meta';
      section.classList.add('case-intro');
    }
    section.append(element);
  }
}
