import { imageDescriptor, mediaQueries } from './media-assets.js?v=5';
import { scheduleFrame } from './schedule.js?v=1';

function caseFigure(block, media) {
  const figure = document.createElement('figure');
  figure.className = block.height > block.width * 1.4 ? 'case-portrait' : 'case-landscape';
  const image = media.image({ ...block,
    sizes: block.height > block.width * 1.4 ? '(max-width: 600px) 43vw, 360px' : '(max-width: 600px) 90vw, 1100px',
  }, { largest: true });
  if (block.trimTop) image.dataset.trimTop = '';
  const frame = block.cropLeft ? document.createElement('div') : image;
  if (block.background) {
    frame.style.background = block.background;
    frame.style.padding = '16px';
  }
  if (block.cropLeft) {
    // Keep padding outside the crop so all source sizes show the same area.
    frame.style.borderRadius = '8px';
    image.style.borderRadius = '0';
    image.style.aspectRatio = `${block.width - block.cropLeft} / ${block.height}`;
    image.style.objectPosition = 'right center';
    frame.append(image);
  }
  if (block.video) {
    const video = media.video({ ...block, poster: image.src, alt: block.alt + ' walkthrough' },
      { small: matchMedia(mediaQueries.nativeScroll).matches });
    figure.append(media.present(video));
  } else if (block.mobileImage) {
    const mobile = imageDescriptor(block.mobileImage);
    const picture = document.createElement('picture');
    const source = document.createElement('source');
    source.media = '(max-width: 800px)';
    source.srcset = mobile.srcset;
    source.sizes = 'calc(100vw - 64px)';
    source.width = mobile.width;
    source.height = mobile.height;
    picture.append(source, image);
    figure.append(picture);
  } else figure.append(frame);
  if (block.caption) {
    const caption = document.createElement('figcaption');
    const label = document.createElement('span');
    label.textContent = block.caption;
    caption.append(label);
    figure.append(caption);
  }
  return figure;
}

function caseCarousel({ label, title, images }, media) {
  const carousel = document.createElement('section');
  carousel.className = 'case-carousel';
  if (images.every((image) => image.height > image.width * 1.4)) {
    carousel.classList.add('case-carousel-portrait');
    const widestRatio = Math.max(...images.map((image) => image.width / image.height));
    carousel.style.setProperty('--gallery-portrait-ratio', widestRatio);
  }
  carousel.setAttribute('aria-label', label);
  if (title) {
    const heading = document.createElement('h3');
    heading.className = 'case-carousel-title';
    heading.textContent = title;
    carousel.append(heading);
  }
  const viewport = document.createElement('div');
  viewport.className = 'case-carousel-viewport';
  const track = document.createElement('div');
  track.className = 'case-carousel-track';
  const slides = images.map((image) => {
    const slide = document.createElement('div');
    slide.className = 'case-carousel-slide';
    const figure = caseFigure({ ...image, fit: 'contain' }, media);
    slide.append(figure);
    return slide;
  });
  track.append(...slides);
  let current = 0;
  let target;
  slides.forEach((slide, index) => {
    slide.firstElementChild.addEventListener('click', () => {
      if (index !== current) goTo(index);
    });
  });
  function goTo(index) {
    index = Math.max(0, Math.min(slides.length - 1, index));
    if (target === index) return;
    const left = slides[index].offsetLeft - slides[0].offsetLeft;
    target = Math.abs(left - track.scrollLeft) > 1 ? index : undefined;
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    track.scrollTo({ left, behavior });
  }
  function arrow(direction, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `case-carousel-arrow case-carousel-${direction}`;
    button.setAttribute('aria-label', label);
    const path = direction === 'previous' ? 'M15 6 9 12 15 18' : 'M9 6 15 12 9 18';
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
    return button;
  }
  const previous = arrow('previous', 'previous screen');
  const next = arrow('next', 'next screen');
  previous.addEventListener('click', () => goTo((target ?? current) - 1));
  next.addEventListener('click', () => goTo((target ?? current) + 1));
  viewport.append(track, previous, next);
  const controls = document.createElement('div');
  controls.className = 'case-carousel-dots';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'gallery screens');
  const rail = document.createElement('div');
  rail.className = 'case-carousel-dot-rail';
  controls.append(rail);
  const dots = slides.map((_, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', `show screen ${index + 1} of ${slides.length}`);
    dot.addEventListener('click', () => goTo(index));
    rail.append(dot);
    return dot;
  });
  const visibleDots = Math.min(5, dots.length);
  controls.style.setProperty('--gallery-dot-count', visibleDots);
  function paintDots(position) {
    const first = Math.max(0, Math.min(position - 2, dots.length - visibleDots));
    const center = Math.max(1, Math.min(position, dots.length - 2));
    rail.style.setProperty('--gallery-dot-start', first);
    dots.forEach((dot, index) => {
      const column = index - first;
      const edge = Math.max(0, Math.min(1, column + 1, visibleDots - column));
      const size = dots.length <= visibleDots ? 1 : Math.max(0, 1 - .3 * Math.max(0, Math.abs(index - center) - 1));
      const selected = Math.max(0, 1 - Math.abs(index - position));
      dot.style.setProperty('--gallery-dot-size', size * edge);
      dot.style.setProperty('--gallery-dot-emphasis', (.45 + .55 * selected) * edge);
      const firstVisible = Math.round(first);
      dot.tabIndex = index >= firstVisible && index < firstVisible + visibleDots ? 0 : -1;
    });
  }
  function markCurrent() {
    slides.forEach((slide, index) => {
      slide.dataset.galleryPosition = index === current ? 'current' : index < current ? 'previous' : 'next';
    });
    dots[current].setAttribute('aria-current', 'true');
    previous.disabled = current === 0;
    next.disabled = current === dots.length - 1;
  }
  function paintSlides(position) {
    slides.forEach((slide, index) => {
      const distance = index - position;
      slide.style.setProperty('--gallery-distance', Math.min(1, Math.abs(distance)));
      slide.style.setProperty('--gallery-anchor', distance < 0 ? 'right' : 'left');
    });
  }
  markCurrent();
  paintSlides(0);
  paintDots(0);
  const updateScroll = scheduleFrame(() => {
    if (!track.clientWidth || slides.length < 2) return;
    const stride = slides[1].getBoundingClientRect().left - slides[0].getBoundingClientRect().left;
    if (!stride) return;
    const position = track.scrollLeft / stride;
    if (target !== undefined && Math.abs(position - target) * stride <= 1) target = undefined;
    paintSlides(position);
    paintDots(position);
    const active = Math.max(0, Math.min(dots.length - 1, Math.round(position)));
    if (current === active) return;
    dots[current].removeAttribute('aria-current');
    current = active;
    markCurrent();
  });
  track.addEventListener('scroll', updateScroll, { passive: true });
  const clearTarget = () => { target = undefined; };
  track.addEventListener('pointerdown', clearTarget, { passive: true });
  track.addEventListener('wheel', clearTarget, { passive: true });
  track.addEventListener('scrollend', clearTarget, { passive: true });
  carousel.append(viewport, controls);
  return carousel;
}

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
    if (block.type === 'gallery') {
      content.append(caseCarousel(block, media));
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
      const figure = caseFigure(block, media);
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
