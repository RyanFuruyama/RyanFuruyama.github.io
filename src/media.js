import { imageDescriptor, videoDescriptor } from './media-assets.js?v=5';

export function createMediaManager({ root, reducedMotion }) {
  const videos = new Set(), pending = new WeakSet();
  const shouldPlay = (video) => {
    if (!video.isConnected || document.hidden || reducedMotion.matches || video.closest('[hidden], .bit-card.is-flipped')) return false;
    const stage = root.getBoundingClientRect(), bounds = video.getBoundingClientRect();
    return bounds.width > 0 && bounds.height > 0 && bounds.bottom > Math.max(0, stage.top) && bounds.top < Math.min(innerHeight, stage.bottom);
  };
  function sync() {
    for (const video of videos) {
      const play = shouldPlay(video);
      video.autoplay = play;
      if (!play) { if (!video.paused) video.pause(); continue; }
      if (!video.hasAttribute('src')) video.src = video.dataset.src;
      if (video.paused && !pending.has(video)) {
        pending.add(video);
        Promise.resolve(video.play()).then(() => {
          // Playback can resolve after a navigation or flip. Recheck visibility
          // rather than letting a stale play request restart a hidden video.
          if (!videos.has(video) || !shouldPlay(video)) video.pause();
        }).catch(() => {}).finally(() => pending.delete(video));
      }
    }
  }
  const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(sync, { threshold: .05 });
  // Geometry can change without an intersection threshold crossing (scrolling
  // headers, card flips, viewport changes), so these all use the same policy.
  root.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  document.addEventListener('visibilitychange', sync);
  reducedMotion.addEventListener('change', sync);

  function image(asset, options) {
    const source = imageDescriptor(asset, options);
    const element = document.createElement('img');
    element.src = source.src; element.srcset = source.srcset; element.sizes = source.sizes;
    element.width = source.width; element.height = source.height; element.alt = source.alt || '';
    element.loading = options?.expanded ? 'eager' : 'lazy'; element.decoding = 'async'; element.draggable = false;
    element.style.objectFit = source.fit || 'cover';
    if (source.image) element.dataset.asset = source.image;
    if (source.background) element.dataset.background = source.background;
    return element;
  }
  function video(asset, { expanded = false, small = true, startAt = 0 } = {}) {
    const source = videoDescriptor(asset, { expanded, small });
    const element = document.createElement('video');
    element.dataset.src = source.src; element.poster = source.poster;
    if (source.background) element.dataset.background = source.background;
    element.muted = element.defaultMuted = element.loop = element.playsInline = true;
    element.setAttribute('muted', ''); element.setAttribute('playsinline', '');
    element.controls = false; element.preload = source.preload;
    element.width = source.width; element.height = source.height;
    element.style.objectFit = source.fit || 'cover';
    element.setAttribute('aria-label', source.alt || `${source.title} prototype video`);
    if (expanded) element.src = source.src;
    element.addEventListener('loadedmetadata', () => {
      if (startAt > 0 && Number.isFinite(element.duration)) element.currentTime = Math.max(0, Math.min(startAt, element.duration - .01));
      sync();
    }, { once: true });
    videos.add(element); observer?.observe(element);
    return element;
  }
  function release(container) {
    for (const element of container.querySelectorAll('video')) {
      element.pause(); observer?.unobserve(element); videos.delete(element);
    }
  }
  return { image, video, present, release, sync };
}

function present(element) {
  if (element.tagName !== 'VIDEO' || !element.poster) return element;
  const frame = document.createElement('span');
  frame.className = 'video-stage';
  frame.style.aspectRatio = `${element.width} / ${element.height}`;
  const poster = document.createElement('img');
  poster.className = 'video-stage-poster';
  poster.src = element.poster;
  poster.alt = '';
  poster.draggable = false;
  poster.style.objectFit = element.style.objectFit;
  frame.append(element, poster);

  let waitingForFrame = false;
  function revealVideo() {
    waitingForFrame = false;
    if (!element.paused && !element.seeking && element.readyState >= 2) poster.remove();
  }
  function waitForFrame() {
    if (waitingForFrame || poster.parentNode !== frame || element.paused || element.seeking) return;
    waitingForFrame = true;
    if (typeof element.requestVideoFrameCallback === 'function') element.requestVideoFrameCallback(revealVideo);
    else requestAnimationFrame(() => requestAnimationFrame(revealVideo));
  }
  element.addEventListener('playing', waitForFrame);
  element.addEventListener('seeked', waitForFrame);
  element.addEventListener('error', () => frame.append(poster));
  return frame;
}

export function freezeMedia(source, { captureFrame = true } = {}) {
  let result;
  if (source.tagName === 'VIDEO') {
    const showingPoster = source.parentElement?.querySelector('.video-stage-poster');
    if (captureFrame && !showingPoster && source.readyState >= 2 && source.videoWidth && source.videoHeight) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(1600, source.videoWidth);
      canvas.height = Math.round(source.videoHeight * canvas.width / source.videoWidth);
      try { canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height); result = canvas; } catch { /* Fall back to the poster. */ }
    }
    if (!result) {
      result = document.createElement('img');
      result.src = source.poster;
      result.width = source.width;
      result.height = source.height;
    }
  } else {
    result = source.cloneNode(); result.removeAttribute('srcset'); result.removeAttribute('sizes');
    result.src = source.currentSrc || source.src; result.loading = 'eager';
  }
  // Preserve crop offsets on bit cards as well as object fit during transitions.
  result.style.cssText = source.style.cssText;
  result.style.objectFit ||= 'cover';
  if (source.dataset.background) result.dataset.background = source.dataset.background;
  return result;
}
