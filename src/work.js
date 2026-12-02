import { createMediaManager, freezeMedia } from './media.js?v=5';
import { mediaQueries, assetFrameSize } from './media-assets.js?v=5';
import { renderCaseStudyContent } from './case-study.js?v=5';
import { createMetaballPainting } from './metaball-painting.js?v=2';
import { createBitCard } from './bit-card.js?v=29';
import { scheduleFrame } from './schedule.js?v=1';
import { createHairTracker } from './hairtracker.js?v=6';
import { workAssets } from './work-assets.js?v=25';
import { caseStudies } from './project-content.js?v=10';

const projects = [
  { id: 'supio', title: 'Supio', detail: 'coming soon', image: 'supio', video: 'supio-prototype', width: 3218, height: 1914, fit: 'contain', background: '#fff', alt: 'Supio legal workspace with an AI chat and case navigation' },
  { id: 'splice', title: 'Splice AI assistant', image: 'splice', header: { image: 'splice-studio-one', width: 3002, height: 1862, widths: [640, 1200, 1800, 3002], fit: 'contain', background: 'transparent', alt: 'Splice Search with Sound in Studio One, with an audio sample dragged into the Splice side panel' }, width: 1084, height: 1740, widths: [480, 800, 1084], fit: 'contain', background: 'transparent', alt: 'An audio sample being dragged into Splice search with sound' },
  { id: 'output', title: 'Output Arcade', image: 'output-interface', width: 1900, height: 1786, widths: [640, 1200, 1800], fit: 'contain', background: 'transparent', header: { image: 'output-legacy-header', width: 1243, height: 1199, widths: [640, 1200, 1243], fit: 'cover', background: 'transparent', alt: 'Output Arcade Field of Sounds instrument artwork' }, alt: 'Output Arcade browser behind a pastel Drip instrument interface' },
  { id: 'astra', title: 'unreleased synth', image: 'unreleased-synth', width: 3642, height: 1454, fit: 'contain', background: '#000', alt: 'Unreleased Astra Play synthesizer interface with envelope, FM, and filter controls' },
  { id: 'tomatoshark', title: 'TomatoShark', image: 'tomatoshark-vinyl', width: 1536, height: 1024, widths: [640, 1200, 1536], header: { image: 'tomatoshark-header', width: 1500, height: 1249, widths: [640, 1200, 1500], background: '#000', alt: 'Browsing vinyl records in a record shop' }, fit: 'contain', background: 'transparent', alt: 'A pink TomatoShark record sleeve beside a translucent red vinyl record' },
];
const playProjects = [
  { id: 'hairtracker', title: 'hairtracker', section: 'play', width: 1804, height: 1804 },
  { id: 'metaball-painting', title: 'metaball painting', section: 'play', width: 1804, height: 1804 },
];
let hairToy;
let paintingToy;
function projectImage(project, expanded = false) { return media.image(project, { expanded }); }
function projectMedia(project, expanded = false, startAt = 0, small = !expanded || matchMedia(mediaQueries.compactVideo).matches) {
  if (project.id === 'metaball-painting') {
    const preview = document.createElement('span');
    preview.className = 'paint-card-preview'; preview.setAttribute('aria-hidden', 'true');
    return preview;
  }
  if (!project.image && !project.video) {
    const placeholder = document.createElement('span');
    placeholder.className = 'project-placeholder'; placeholder.setAttribute('aria-hidden', 'true');
    return placeholder;
  }
  return project.video ? media.video(project, { expanded, startAt, small }) : projectImage(project, expanded);
}
function syncVideos() { media.sync(); }

function setProjectMedia(project, startAt = 0) {
  hairToy?.stop();
  paintingToy?.stop();
  media.release(hero);
  hero.style.background = project.header?.background || project.background || '';
  hero.dataset.project = project.id;
  hero.removeAttribute('aria-hidden');
  if (project.id === 'hairtracker') {
    hairToy ||= createHairTracker();
    hero.replaceChildren(hairToy.element);
  } else if (project.id === 'metaball-painting') {
    paintingToy ||= createMetaballPainting();
    hero.replaceChildren(paintingToy.element);
  } else hero.replaceChildren(projectMedia(project, true, startAt));
  renderCaseStudy(project.id);
}
function renderCaseStudy(id) {
  const content = document.querySelector('.project-content');
  media.release(content);
  content.replaceChildren();
  content.hidden = ['hairtracker', 'metaball-painting'].includes(id);
  if (content.hidden) { content.append(title); return; }
  renderCaseStudyContent(content, title, caseStudies[id], media);
}

for (const years of document.querySelectorAll('[data-career-start]')) {
  years.textContent = `${new Date().getFullYear() - Number(years.dataset.careerStart)} years`;
}
const main = document.querySelector('main');
const stage = document.querySelector('.work-stage');
const nativeScroll = matchMedia(mediaQueries.nativeScroll);
function scrollPosition() {
  return nativeScroll.matches ? Math.max(0, window.scrollY) : stage.scrollTop;
}
function setScrollPosition(top) {
  if (nativeScroll.matches) window.scrollTo({ top, left: 0, behavior: 'instant' });
  else stage.scrollTop = top;
}
// View restoration is owned here rather than competing with browser restoration.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const index = document.querySelector('.work-index');
const grid = document.querySelector('.work-index .work-grid');
const playIndex = document.querySelector('.play-index');
const playGrid = document.querySelector('.play-grid');
const article = document.querySelector('.project-view');
const hero = document.querySelector('.project-hero');
const title = document.querySelector('.project-title');
const nav = document.querySelector('.work-nav');
const aboutNav = document.querySelector('.about-nav');
const playNav = document.querySelector('.play-nav');
const about = document.querySelector('.about-view');
const identityCopy = document.querySelector('.identity-copy');
const identityName = identityCopy.querySelector('h3');
const extraControls = document.querySelector('.ball-controls');
const themeControl = document.querySelector('.identity-controls > .theme-switch');
const controlsPlaceholder = document.createComment('homepage ball controls');
extraControls.before(controlsPlaceholder);
const identity = document.querySelector('.identity');
const mobileHeader = document.querySelector('.mobile-header');
const backControl = document.querySelector('.project-back');
const backPlaceholder = document.createComment('project back control');
backControl.before(backPlaceholder);
let lastHeaderScroll = 0;
let headerTravel = 0;

function syncMobileHeader() {
  const active = nativeScroll.matches;
  mobileHeader.hidden = !active;
  mobileHeader.classList.remove('is-scrolled-away');
  identity.inert = active && view !== 'home';
  mobileHeader.querySelector('.mobile-header-name').hidden = view === 'home';
  extraControls.classList.toggle('mobile-ball-controls', active);
  if (active) {
    mobileHeader.querySelector('.mobile-header-back').append(backControl);
    mobileHeader.querySelector('.mobile-header-theme').append(themeControl);
    if (extraControls.parentElement !== main) main.append(extraControls);
  } else {
    backPlaceholder.after(backControl);
    controlsPlaceholder.after(extraControls);
    extraControls.after(themeControl);
  }
  backControl.hidden = active ? view === 'home' : view !== 'project';
  lastHeaderScroll = scrollPosition();
  headerTravel = 0;
}

function positionMobileControls() {
  if (!nativeScroll.matches || view !== 'home') return;
  const bottom = identityCopy.querySelector('p').getBoundingClientRect().bottom;
  extraControls.style.top = `${Math.max(mobileHeader.getBoundingClientRect().bottom, bottom + 8)}px`;
}
const scheduleMobileControls = scheduleFrame(positionMobileControls);
window.addEventListener('resize', scheduleMobileControls);
document.addEventListener('portfolio-typography-change', scheduleMobileControls);
document.fonts.ready.then(scheduleMobileControls);
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(scheduleMobileControls).observe(identityCopy);

function updateHeaderOnScroll() {
  if (mobileHeader.hidden) return;
  const top = scrollPosition();
  const delta = top - lastHeaderScroll;
  lastHeaderScroll = top;
  if (top <= 24) {
    mobileHeader.classList.remove('is-scrolled-away');
    headerTravel = 0;
    return;
  }
  if (Math.abs(delta) < .5) return;
  if (Math.sign(delta) !== Math.sign(headerTravel)) headerTravel = 0;
  headerTravel += delta;
  if (top > 120 && headerTravel > 12) mobileHeader.classList.add('is-scrolled-away');
  if (headerTravel < -8) mobileHeader.classList.remove('is-scrolled-away');
}

const controlAnimations = new WeakMap();

function animateControls(open) {
  const target = themeControl.getBoundingClientRect();
  const units = [...extraControls.querySelectorAll('.ball-control-unit')].filter((unit) => !unit.hidden);
  units.forEach((unit, index) => {
    controlAnimations.get(unit)?.cancel();
    const bounds = unit.getBoundingClientRect();
    const dx = target.right - bounds.right;
    const dy = target.top + target.height / 2 - bounds.top - bounds.height / 2;
    const distance = Math.hypot(dx, dy) || 1;
    const overshoot = `translate(${-dx / distance * 8}px, ${-dy / distance * 8}px) scale(1.02)`;
    const frames = open ? [
      { transform: `translate(${dx}px, ${dy}px) scale(.7)`, opacity: 0, visibility: 'visible' },
      { transform: overshoot, opacity: 1, visibility: 'visible', offset: .78 },
      { transform: 'translate(0, 0) scale(1)', opacity: 1, visibility: 'visible' },
    ] : [
      { transform: 'translate(0, 0) scale(1)', opacity: 1, visibility: 'visible' },
      { transform: `translate(${dx * .8}px, ${dy * .8}px) scale(.9)`, opacity: 1, visibility: 'visible', offset: .72 },
      { transform: `translate(${dx}px, ${dy}px) scale(.7)`, opacity: 0, visibility: 'visible' },
    ];
    const animation = unit.animate(frames, {
      duration: open ? 650 : 500,
      delay: open ? (units.length - 1 - index) * 35 : index * 20,
      easing: open ? 'cubic-bezier(.2,.8,.2,1)' : 'cubic-bezier(.45,0,.55,1)',
      fill: 'backwards',
    });
    controlAnimations.set(unit, animation);
    animation.finished.catch(() => {}).finally(() => {
      if (controlAnimations.get(unit) === animation) controlAnimations.delete(unit);
    });
  });
}
const navigation = document.querySelector('.bottom-nav');
function sizeNavBackdrop() {
  const bounds = navigation.getBoundingClientRect();
  document.documentElement.style.setProperty('--nav-width', `${bounds.width}px`);
  document.documentElement.style.setProperty('--nav-height', `${bounds.height}px`);
}
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(sizeNavBackdrop).observe(navigation);
window.addEventListener('resize', sizeNavBackdrop);
document.fonts.ready.then(sizeNavBackdrop);
sizeNavBackdrop();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const media = createMediaManager({ root: stage, reducedMotion: reduced });
const hoverColors = ['#a47827', '#5e7545', '#6ca0bb', '#a73a35', '#ffdd00'];
let view = 'home';
let selected;
let busy = false;
let scrollTotal = 0;
let lastScroll = 0;
let lockedUntil = 0;
let navigationScrollDirection = 0;
let indexScroll = 0;
let transitionScroll;
const viewStorageKey = 'portfolio-view';

function saveView() {
  try {
    sessionStorage.setItem(viewStorageKey, JSON.stringify({
      view, project: view === 'project' ? selected?.project.id : null,
      scrollTop: scrollPosition(), indexScroll,
    }));
  } catch {}
}

function restoreView() {
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(viewStorageKey)); } catch {}
  const unavailablePlay = !playNav && (saved?.view === 'play' || (saved?.view === 'project' && playProjects.some(({ id }) => id === saved.project)));
  const next = unavailablePlay ? 'work' : ['home', 'work', 'play', 'about', 'project'].includes(saved?.view) ? saved.view : 'home';
  const project = (playNav ? [...projects, ...playProjects] : projects).find((item) => item.id === saved?.project);
  if (next === 'project' && project) {
    selected = { project, card: (project.section === 'play' ? playGrid : grid).querySelector(`[data-project="${project.id}"]`) };
    title.textContent = project.title;
    setProjectMedia(project);
    indexScroll = Number.isFinite(saved.indexScroll) ? Math.max(0, saved.indexScroll) : 0;
  }
  setView(next === 'project' && !project ? 'work' : next, false);
  const restoredView = view;
  const top = !unavailablePlay && Number.isFinite(saved?.scrollTop) ? Math.max(0, saved.scrollTop) : 0;
  setScrollPosition(top);
  // Font loading can change the height of the About section after initial layout.
  document.fonts.ready.then(() => {
    if (view === restoredView && !userInteracted) setScrollPosition(top);
  });
}
let userInteracted = false;
window.addEventListener('pointerdown', () => { userInteracted = true; }, { once: true, passive: true });
window.addEventListener('wheel', () => { userInteracted = true; }, { once: true, passive: true });
window.addEventListener('keydown', () => { userInteracted = true; }, { once: true });

function alignWorkToGrid() {
  // Keep card edges and the gap on the same 24px lattice as the background.
  // Two columns need a total width of 48n + 24 for every edge to line up.
  const wasHidden = stage.hidden;
  stage.hidden = false;
  stage.style.removeProperty('--work-top');
  const style = getComputedStyle(stage);
  const left = parseFloat(style.paddingLeft);
  const right = parseFloat(style.paddingRight);
  const top = parseFloat(style.paddingTop);
  const canvasBounds = document.querySelector('#graph-paper').getBoundingClientRect();
  const bounds = { width: document.documentElement.clientWidth || window.innerWidth, height: canvasBounds.height };
  const available = Math.min(1200, bounds.width - left - right - 24);
  const mobile = nativeScroll.matches;
  const contentWidth = mobile ? Math.max(24, bounds.width - left - right) : Math.max(24, Math.floor((available - 24) / 48) * 48 + 24);
  const preferredLeft = (bounds.width - contentWidth) / 2;
  const snappedLeft = mobile ? left : bounds.width / 2 + Math.round((preferredLeft - bounds.width / 2) / 24) * 24;
  stage.style.setProperty('--work-width', mobile ? '100%' : `${contentWidth}px`);
  stage.style.setProperty('--work-left', mobile ? '0px' : `${snappedLeft - left}px`);
  stage.style.setProperty('--stage-right-padding', `${right}px`);
  stage.style.setProperty('--work-top', `${bounds.height / 2 + Math.ceil((top - bounds.height / 2) / 24) * 24}px`);
  layoutWorkAssets();
  stage.hidden = wasHidden;
}

for (const project of [...projects, ...playProjects]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'work-card';
  button.dataset.project = project.id;
  button.style.setProperty('--project-aspect', project.video ? '1600 / 944' : `${project.width} / ${project.height}`);
  button.setAttribute('aria-label', `open ${project.title}`);
  const box = document.createElement('span');
  box.className = 'work-box';
  box.setAttribute('aria-hidden', 'true');
  const surface = document.createElement('span');
  surface.className = 'work-surface';
  surface.style.background = project.background || '';
  const media = projectMedia(project);
  if (media.tagName === 'IMG') {
    const updateMask = () => {
      surface.style.setProperty('--work-mask', `url("${media.currentSrc || media.src}")`);
    };
    surface.style.setProperty('--work-mask-fit', media.style.objectFit || 'cover');
    media.addEventListener('load', updateMask);
    updateMask();
  }
  surface.append(media);
  box.append(surface);
  const slot = document.createElement('span');
  slot.className = 'work-slot';
  slot.append(box);
  const label = document.createElement('span');
  label.className = 'work-caption';
  label.textContent = project.title;
  button.append(slot, label);
  if (project.detail) {
    const detail = document.createElement('span');
    detail.className = 'work-detail';
    detail.textContent = project.detail;
    button.append(detail);
  }
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch' || reduced.matches) return;
    box.classList.remove('is-distorting');
    box.style.setProperty('--grain-color', hoverColors[Math.floor(Math.random() * hoverColors.length)]);
    void box.offsetWidth;
    box.classList.add('is-distorting');
  });
  box.addEventListener('animationend', (event) => {
    if (event.animationName === 'grain-fade') box.classList.remove('is-distorting');
  });
  button.addEventListener('click', () => openProject(project, button));
  (project.section === 'play' ? playGrid : grid).append(button);
}

// Asset-only work shares the same lazy playback and offscreen pause behavior.
const assetsGrid = document.querySelector('.work-assets-grid');
for (const [assetIndex, asset] of workAssets.entries()) {
  const figure = document.createElement('figure');
  figure.className = 'work-asset';
  figure.dataset.asset = asset.id;
  const assetMedia = projectMedia(asset, false, 0, nativeScroll.matches);
  if (assetMedia.tagName === 'IMG') assetMedia.sizes = '(max-width: 800px) calc(100vw - 40px), 600px';
  const frame = document.createElement('div');
  frame.className = 'work-asset-frame';
  const croppedHeight = asset.height - (asset.cropTop || 0) - (asset.cropBottom || 0);
  const frameSize = assetFrameSize(asset);
  frame.style.aspectRatio = `${frameSize.width} / ${frameSize.height}`;
  if (asset.cropTop || asset.cropBottom || asset.cropLeft || asset.cropRight) {
    frame.classList.add('is-cropped');
    assetMedia.style.width = `${asset.width / frameSize.width * 100}%`;
    assetMedia.style.left = `${-(asset.cropLeft || 0) / frameSize.width * 100}%`;
    assetMedia.style.height = 'auto';
    assetMedia.style.top = `${-(asset.cropTop || 0) / croppedHeight * 100}%`;
  }
  frame.append(assetMedia);
  figure.append(createBitCard(frame, asset, assetIndex, syncVideos));
  assetsGrid.append(figure);
}

let assetLayoutKey;
function layoutWorkAssets(force = false) {
  const width = assetsGrid.getBoundingClientRect().width;
  if (!width) return;
  const columns = window.innerWidth <= 800 ? 1 : 2;
  const key = `${width}|${columns}`;
  if (!force && key === assetLayoutKey) return;
  assetLayoutKey = key;
  const gap = 24;
  const columnWidth = (width - gap * (columns - 1)) / columns;
  const heights = Array(columns).fill(0);
  [...assetsGrid.children].forEach((figure, i) => {
    const column = heights.indexOf(Math.min(...heights));
    const asset = workAssets[i];
    const frameSize = assetFrameSize(asset);
    const naturalHeight = columnWidth * (asset.displayScale || 1) * frameSize.height / frameSize.width;
    const card = figure.querySelector('.bit-card');
    const rows = Math.ceil(card?.offsetHeight || naturalHeight);
    figure.style.gridColumn = String(column + 1);
    figure.style.gridRow = `${heights[column] + 1} / span ${rows}`;
    heights[column] += rows + gap;
  });
}
const scheduleAssetLayout = scheduleFrame(() => layoutWorkAssets(true));
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(scheduleAssetLayout).observe(assetsGrid);
  const cardObserver = new ResizeObserver(scheduleAssetLayout);
  assetsGrid.querySelectorAll('.bit-card').forEach((card) => cardObserver.observe(card));
}

function snapshotIdentity() {
  const bounds = identityCopy.getBoundingClientRect();
  const copy = identityCopy.cloneNode(true);
  copy.className = 'identity-snapshot';
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  Object.assign(copy.style, { left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px` });
  for (let i = 0; i < identityCopy.children.length; i++) {
    const style = getComputedStyle(identityCopy.children[i]);
    const line = copy.children[i];
    for (const property of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'whiteSpace', 'visibility', 'transform', 'margin']) {
      line.style[property] = style[property];
    }
  }
  main.append(copy);
  return copy;
}

function setView(next, animate = true) {
  const fromHome = view === 'home';
  const changingHome = animate && !reduced.matches && fromHome !== (next === 'home');
  const changingIdentity = changingHome && !nativeScroll.matches;
  const oldIdentity = changingIdentity ? snapshotIdentity() : null;
  view = next;
  main.dataset.view = next;
  document.documentElement.dataset.view = next;
  stage.hidden = next === 'home';
  if (nativeScroll.matches) setScrollPosition(0);
  index.hidden = next !== 'work';
  playIndex.hidden = next !== 'play';
  article.hidden = next !== 'project';
  syncMobileHeader();
  about.hidden = next !== 'about';
  if (next === 'work') layoutWorkAssets();
  stage.setAttribute('aria-label', next === 'about' ? 'about Ryan' : next === 'play' || (next === 'project' && selected?.project.section === 'play') ? 'play' : 'selected work');
  nav.removeAttribute('aria-current');
  playNav?.removeAttribute('aria-current');
  aboutNav.removeAttribute('aria-current');
  const activeSection = next === 'project' ? selected?.project.section || 'work' : next;
  if (activeSection === 'work') nav.setAttribute('aria-current', 'page');
  if (activeSection === 'play') playNav?.setAttribute('aria-current', 'page');
  if (next === 'about') aboutNav.setAttribute('aria-current', 'page');
  scrollTotal = 0;
  main.style.setProperty('--scroll-pressure', '0');
  extraControls.inert = next !== 'home';
  document.dispatchEvent(new Event('portfolio-view-change'));
  positionMobileControls();
  if (next === 'project' && selected?.project.id === 'hairtracker') hairToy?.start();
  else hairToy?.stop();
  if (next === 'project' && selected?.project.id === 'metaball-painting') paintingToy?.start();
  else paintingToy?.stop();
  syncVideos();
  if (changingHome) animateControls(next === 'home');
  if (changingIdentity) {
    oldIdentity.animate([{ translate: '0px 0px' }, { translate: `0px ${-innerHeight}px` }],
      { duration: fromHome ? 650 : 400, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' })
      .finished.catch(() => {}).finally(() => oldIdentity.remove());
    const incoming = next === 'home' ? identityCopy : identityName;
    incoming.animate([{ translate: `0px ${-innerHeight}px` }, { translate: '0px 0px' }],
      { duration: next === 'home' ? 650 : 450, delay: next === 'home' ? 100 : 500,
        easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  }
}

function snapshotPage() {
  if (reduced.matches) return null;
  const copy = stage.cloneNode(false);
  for (const child of stage.children) {
    if (!child.hidden) copy.append(child.cloneNode(true));
  }
  copy.classList.add('page-snapshot');
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  copy.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
  // Hidden views never contribute pixels to the transition. In particular,
  // don't draw every gallery video into a canvas while leaving a project.
  copy.querySelectorAll('[hidden]').forEach((element) => element.remove());
  const originals = [...stage.querySelectorAll('video')].filter((video) => !video.closest('[hidden]'));
  copy.querySelectorAll('video').forEach((video, i) => video.replaceWith(freezeMedia(originals[i])));
  main.append(copy);
  copy.scrollTop = scrollPosition();
  return copy;
}

function exitPage(copy, direction = -1, duration = 800) {
  if (!copy) return Promise.resolve();
  return copy.animate([{ transform: 'translateY(0)' }, { transform: nativeScroll.matches ? `translateY(${direction * innerHeight}px)` : `translateY(${direction * 100}%)` }],
    { duration, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' }).finished
    .catch(() => {}).finally(() => copy.remove());
}

function minimizeGrid(copy) {
  if (!copy) return Promise.resolve();
  const elements = copy.querySelectorAll('.work-card, .section-label, .work-assets-grid');
  return Promise.all(Array.from(elements, (element) => element.animate([
    { transform: 'scale(1)', opacity: 1 },
    { transform: 'scale(.7)', opacity: 0 },
  ], { duration: 440, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {})))
    .finally(() => copy.remove());
}

function fadeSnapshot(copy) {
  if (!copy) return Promise.resolve();
  return copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished
    .catch(() => {}).finally(() => copy.remove());
}

function morph(from, to, source, destination, duration = 720) {
  if (reduced.matches || !from.width || !from.height || !to.width || !to.height) return Promise.resolve();
  // A live game is a canvas, not a photograph. Reveal it directly instead of
  // hiding it behind an empty image-morph layer during the project transition.
  if (source.querySelector('.metaball-painting') || destination.querySelector('.metaball-painting')) {
    return destination.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: 350, easing: 'ease-out' }).finished.catch(() => {});
  }
  const clone = document.createElement('div');
  clone.className = 'morph-box';
  clone.setAttribute('aria-hidden', 'true');
  // Each image carries its own backdrop through the crossfade. Keeping it on
  // the outer layer leaves the hero's black fill behind a transparent card.
  clone.style.background = 'transparent';
  const fromRadius = getComputedStyle(source.querySelector('.work-surface') || source).borderRadius;
  const toRadius = getComputedStyle(destination.querySelector('.work-surface') || destination).borderRadius;
  const sourceImage = source.querySelector('img, video');
  const destinationImage = destination.querySelector('img, video');
  if (sourceImage) {
    const image = freezeMedia(sourceImage);
    image.style.background = sourceImage.dataset.background || 'transparent';
    clone.append(image);
    if (destinationImage?.dataset.asset && destinationImage.dataset.asset !== sourceImage.dataset.asset) {
      const targetImage = freezeMedia(destinationImage);
      targetImage.style.background = destinationImage.dataset.background || 'transparent';
      Object.assign(image.style, { position: 'absolute', inset: '0' });
      Object.assign(targetImage.style, { position: 'absolute', inset: '0' });
      clone.append(targetImage);
      const blend = { duration: duration * 460 / 720, delay: duration * 80 / 720, easing: 'ease-in-out', fill: 'both' };
      image.animate([{ opacity: 1 }, { opacity: 0 }], blend);
      targetImage.animate([{ opacity: 0 }, { opacity: 1 }], blend);
    }
  }
  // Fix the layer's geometry once. Only its compositor transform changes
  // during the migration, so the mosaic cannot be laid out on every frame.
  Object.assign(clone.style, { left: `${to.left}px`, top: `${to.top}px`,
    width: `${to.width}px`, height: `${to.height}px`, transformOrigin: '0 0',
    willChange: 'transform', borderRadius: toRadius });
  const start = `translate3d(${from.left - to.left}px, ${from.top - to.top}px, 0) scale(${from.width / to.width}, ${from.height / to.height})`;
  clone.style.transform = start;
  document.body.append(clone);
  source.style.visibility = 'hidden';
  destination.style.visibility = 'hidden';
  const animation = clone.animate([
    { transform: start, borderRadius: fromRadius },
    { transform: 'translate3d(0, 0, 0) scale(1, 1)', borderRadius: toRadius },
  ], { duration, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' });
  return animation.finished.catch(() => {}).finally(() => {
    clone.remove();
    source.style.visibility = '';
    destination.style.visibility = '';
  });
}

async function openProject(project, card) {
  if (busy || view !== (project.section || 'work')) return;
  busy = true;
  selected = { project, card };
  indexScroll = scrollPosition();
  const box = card.querySelector('.work-box');
  box.classList.remove('is-distorting');
  const from = box.getBoundingClientRect();
  const outgoing = snapshotPage();
  if (outgoing) outgoing.querySelector(`[data-project="${project.id}"] .work-box`).style.visibility = 'hidden';
  index.hidden = true;
  article.hidden = false;
  title.textContent = project.title;
  setProjectMedia(project, box.querySelector('video')?.currentTime || 0);
  setView('project');
  setScrollPosition(0);
  transitionScroll = scrollPosition();
  await Promise.all([
    morph(from, hero.getBoundingClientRect(), box, hero),
    minimizeGrid(outgoing),
    ...(!reduced.matches ? [title.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: 600, easing: 'ease-out' }).finished.catch(() => {})] : []),
  ]);
  (project.id === 'hairtracker' ? hairToy.element.querySelector('.hair-title') : project.id === 'metaball-painting' ? paintingToy.element.querySelector('.paint-title') : title).focus({ preventScroll: true });
  transitionScroll = undefined;
  busy = false;
  lockedUntil = performance.now() + 450;
  saveView();
}

async function goBack(focusReturn = false) {
  if (busy || view === 'home') return;
  busy = true;
  const returningProject = view === 'project';
  const returnDuration = nativeScroll.matches ? 460 : 720;
  if (returningProject) {
    const from = hero.getBoundingClientRect();
    const outgoing = snapshotPage();
    if (outgoing) outgoing.querySelector('.project-hero').style.visibility = 'hidden';
    article.hidden = true;
    index.hidden = false;
    setView(selected.project.section || 'work');
    setScrollPosition(indexScroll);
    const box = selected.card.querySelector('.work-box');
    // Restore the list, then keep the returning artwork in the visible area.
    // A partly offscreen last row needs a different scroll position than the
    // one at which its thumbnail was originally clicked.
    const bounds = box.getBoundingClientRect();
    const topInset = nativeScroll.matches ? 80 : 24;
    const bottomInset = 100;
    const available = Math.max(1, innerHeight - topInset - bottomInset);
    let correction = 0;
    if (bounds.height > available || bounds.top < topInset) correction = bounds.top - topInset;
    else if (bounds.bottom > innerHeight - bottomInset) correction = bounds.bottom - (innerHeight - bottomInset);
    if (correction) setScrollPosition(Math.max(0, scrollPosition() + correction));
    transitionScroll = scrollPosition();
    indexScroll = transitionScroll;
    const destination = box.getBoundingClientRect();
    await Promise.all([
      morph(from, destination, hero, box, returnDuration),
      fadeSnapshot(outgoing),
      ...(!reduced.matches ? Array.from((selected.project.section === 'play' ? playGrid : grid).querySelectorAll('.work-card'), (card) => card.animate([
        { transform: 'scale(.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 },
      ], { duration: returnDuration, easing: 'cubic-bezier(.22,1,.36,1)' }).finished.catch(() => {})) : []),
    ]);
    if (focusReturn) selected.card.focus({ preventScroll: true });
    else if (article.contains(document.activeElement)) document.activeElement.blur();
  } else {
    await transitionHome(focusReturn);
  }
  transitionScroll = undefined;
  busy = false;
  lockedUntil = performance.now() + (returningProject && nativeScroll.matches ? 250 : 850);
  saveView();
}

async function transitionHome(focusReturn = false) {
  const outgoing = snapshotPage();
  setView('home');
  if (!reduced.matches) await exitPage(outgoing, 1, 800);
  main.classList.remove('is-page-sliding');
  if (focusReturn) nav.focus({ preventScroll: true });
  else if (stage.contains(document.activeElement)) document.activeElement.blur();
}

async function showHome(event) {
  event.preventDefault();
  if (busy || view === 'home') return;
  busy = true;
  await transitionHome();
  transitionScroll = undefined;
  busy = false;
  lockedUntil = performance.now() + 850;
  saveView();
}
document.querySelectorAll('.home-link').forEach((link) => link.addEventListener('click', showHome));

async function showWork(next = 'work') {
  if (busy || view === next) return;
  const fromHome = view === 'home';
  const outgoing = fromHome ? null : snapshotPage();
  busy = true;
  if (!reduced.matches && fromHome) main.classList.add('is-page-sliding');
  setView(next);
  setScrollPosition(0);
  if (!reduced.matches) {
    const options = { duration: 800, easing: 'cubic-bezier(.65,0,.25,1)' };
    await Promise.all([
      stage.animate([{ transform: nativeScroll.matches ? `translateY(${innerHeight}px)` : 'translateY(100%)' }, { transform: 'translateY(0)' }], options).finished,
      exitPage(outgoing),
    ]).catch(() => {});
  }
  main.classList.remove('is-page-sliding');
  transitionScroll = undefined;
  busy = false;
  lockedUntil = performance.now() + 850;
  saveView();
}
nav.addEventListener('click', () => view === 'project' && selected.project.section !== 'play' ? goBack() : showWork());
playNav?.addEventListener('click', () => view === 'project' && selected.project.section === 'play' ? goBack() : showWork('play'));
aboutNav.addEventListener('click', () => showWork('about'));
document.querySelector('.project-back').addEventListener('click', () => goBack(true));

function scrollIntent(delta) {
  const now = performance.now();
  if (busy) return;
  if (now < lockedUntil) {
    // Reject the old gesture's momentum, but accept an intentional reversal.
    if (!['home', 'work'].includes(view) || !navigationScrollDirection ||
        Math.sign(delta) === navigationScrollDirection) return;
    lockedUntil = 0;
    scrollTotal = 0;
  }
  // There is no page above home: upward input must never create resistance motion.
  if (view === 'home' && delta <= 0) {
    scrollTotal = 0;
    return;
  }
  if (now - lastScroll > 220 || Math.sign(delta) !== Math.sign(scrollTotal)) scrollTotal = 0;
  lastScroll = now;
  scrollTotal += delta;
  const threshold = view === 'home' || view === 'work' ? 90 : 180;
  if (Math.abs(scrollTotal) < threshold) return;
  navigationScrollDirection = Math.sign(scrollTotal);
  if (view === 'home' && scrollTotal > 0) showWork();
  else if (view !== 'home' && scrollTotal < 0) goBack();
  scrollTotal = 0;
}

window.addEventListener('wheel', (event) => {
  if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  if (busy) { event.preventDefault(); return; }
  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
  // Let the grid scroll naturally; only crossing its top boundary navigates back.
  if (view !== 'home' && (delta > 0 || scrollPosition() > 1)) return;
  if (!nativeScroll.matches || view === 'home') event.preventDefault();
  scrollIntent(delta);
}, { passive: false });

let touchY;
let touchStartedAtTop;
window.addEventListener('touchstart', (event) => {
  if (event.target.closest('.identity-controls, .mobile-ball-controls, .mobile-header, .hairtracker, .metaball-painting')) { touchY = undefined; return; }
  touchY = event.touches.length === 1 ? event.touches[0].clientY : undefined;
  touchStartedAtTop = scrollPosition() <= 1;
  scrollTotal = 0;
}, { passive: true });
window.addEventListener('touchmove', (event) => {
  if (busy && event.touches.length === 1) { if (event.cancelable) event.preventDefault(); return; }
  if (touchY === undefined || event.touches.length !== 1 || event.target.closest('.bottom-nav, .identity-controls, .mobile-ball-controls, .mobile-header, .hairtracker, .metaball-painting')) return;
  const y = event.touches[0].clientY;
  const delta = touchY - y;
  touchY = y;
  if (view !== 'home' && (delta > 0 || scrollPosition() > 1)) return;
  if (nativeScroll.matches && view !== 'home' && !touchStartedAtTop) return;
  if ((!nativeScroll.matches || view === 'home') && event.cancelable) event.preventDefault();
  scrollIntent(delta * 1.6);
}, { passive: false });
window.addEventListener('touchend', () => { touchY = undefined; }, { passive: true });
window.addEventListener('keydown', (event) => {
  if (event.target.closest('.metaball-painting') || event.target.closest('input, textarea, select') || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'Escape') { event.preventDefault(); goBack(true); }
  if (view === 'home' && ['ArrowDown', 'PageDown', ' '].includes(event.key) && event.target === document.body) {
    event.preventDefault(); showWork();
  } else if (view !== 'home' && scrollPosition() <= 1 && ['PageUp', 'ArrowUp'].includes(event.key)) {
    event.preventDefault(); goBack(true);
  }
});
alignWorkToGrid();
restoreView();
let saveTimer;
function onPageScroll() {
  // Home is a gesture-controlled scene; don't scroll into empty document space.
  if (view === 'home' && scrollPosition() > .5) { setScrollPosition(0); return; }
  if (busy && transitionScroll !== undefined && Math.abs(scrollPosition() - transitionScroll) > .5) {
    setScrollPosition(transitionScroll);
    return;
  }
  updateHeaderOnScroll();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveView, 100);
  syncVideos();
}
stage.addEventListener('scroll', onPageScroll, { passive: true });
window.addEventListener('scroll', onPageScroll, { passive: true });
nativeScroll.addEventListener('change', () => {
  const top = nativeScroll.matches ? stage.scrollTop : Math.max(0, window.scrollY);
  if (!nativeScroll.matches) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  setScrollPosition(top);
  syncMobileHeader();
  document.dispatchEvent(new Event('portfolio-view-change'));
  alignWorkToGrid();
});
window.addEventListener('pagehide', saveView);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveView();
});
window.addEventListener('resize', alignWorkToGrid);

document.addEventListener('portfolio-typography-change', () => requestAnimationFrame(alignWorkToGrid));
