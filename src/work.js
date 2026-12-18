import { nextPlayColor } from './play-ui.js?v=5';
import { createMediaManager, freezeMedia } from './media.js?v=7';
import { mediaQueries, assetFrameSize } from './media-assets.js?v=5';
import { renderCaseStudyContent } from './case-study.js?v=22';
import { createMetaballPainting, createTargetColoringPreview } from './metaball-painting.js?v=111';
import { createBitCard } from './bit-card.js?v=51';
import { attachBitSparkle } from './bit-sparkle.js?v=3';
import { playProjectSparkle } from './project-sparkle.js?v=11';
import { scheduleFrame } from './schedule.js?v=1';
import { createHairTracker, createHairTrackerPreview } from './hairtracker.js?v=70';
import { workAssets } from './work-assets.js?v=26';
import { caseStudies } from './project-content.js?v=64';
import { allProjects, projectPath, viewPath } from './projects.js?v=3';

let hairToy;
let paintingToy;
function projectImage(project, expanded = false) { return media.image(project, { expanded }); }
function projectMedia(project, expanded = false, startAt = 0, small = !expanded || matchMedia(mediaQueries.compactVideo).matches) {
  if (project.id === 'hairtracker') return createHairTrackerPreview();
  if (project.id === 'metaball-painting') return createTargetColoringPreview();
  if (!project.image && !project.variants?.length && !project.video) {
    const placeholder = document.createElement('span');
    placeholder.className = 'project-placeholder'; placeholder.setAttribute('aria-hidden', 'true');
    return placeholder;
  }
  return project.video ? media.video(project, { expanded, startAt, small }) : projectImage(project, expanded);
}
function syncVideos() { media.sync(); }

function setProjectMedia(project, startAt = 0) {
  projectFooter.hidden = project.section === 'play';
  heroCaption.textContent = project.heroCaption || '';
  heroCaption.hidden = !project.heroCaption;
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
  } else hero.replaceChildren(media.present(projectMedia(project, true, startAt)));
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
  if (nativeScroll.matches) {
    if (window.scrollY !== top || window.scrollX !== 0) window.scrollTo({ top, left: 0, behavior: 'instant' });
  } else stage.scrollTop = top;
}
// View restoration is owned here rather than competing with browser restoration.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const index = document.querySelector('.work-index');
const grid = document.querySelector('.work-index .work-grid');
const playIndex = document.querySelector('.play-index');
const playGrid = document.querySelector('.play-grid');
const article = document.querySelector('.project-view');
const projectFooter = article.querySelector('.project-footer');
const hero = document.querySelector('.project-hero');
const heroCaption = document.querySelector('.project-hero-caption');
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

const menuToggle = mobileHeader.querySelector('.project-menu-toggle');
const navigation = document.querySelector('.bottom-nav');
const navBackdrop = document.querySelector('.nav-backdrop');
const homeNav = navigation.querySelector('.home-nav');
const menuSurface = main.querySelector('.project-menu-surface');
const [topLine, bottomLine] = menuToggle.querySelectorAll('path');
let menuColor, menuFrame, iconAngle = 0, menuScale = 0;
let menuClosing, resolveClose;

function animateMenu(open) {
  const drop = 150, fade = 150;
  const startScale = menuScale;
  const startOpacity = Number(menuSurface.style.opacity || 1);
  const travel = drop * (open ? 1 - startScale : startScale);
  const duration = open ? travel + fade : travel;
  const turn = open ? 220 : duration;
  const startAngle = iconAngle;
  const endAngle = open ? 45 : 0;
  let elapsed = 0, previous = performance.now();
  function frame() {
    // A busy frame must not spend the entire reveal before the next paint.
    const now = performance.now();
    elapsed = reduced.matches ? duration : Math.min(duration, elapsed + Math.min(32, now - previous));
    previous = now;
    const progress = turn ? Math.min(1, elapsed / turn) : 1;
    iconAngle = startAngle + (endAngle - startAngle) * progress;
    const offset = 3 * (1 - iconAngle / 45);
    topLine.setAttribute('transform', `translate(0 ${-offset}) rotate(${iconAngle} 12 12)`);
    bottomLine.setAttribute('transform', `translate(0 ${offset}) rotate(${-iconAngle} 12 12)`);
    menuScale = open ? Math.min(1, startScale + elapsed / drop) : Math.max(0, startScale - elapsed / drop);
    menuSurface.style.transform = `scaleY(${menuScale})`;
    const fillProgress = travel ? Math.min(1, elapsed / travel) : 1;
    const fillOpacity = open
      ? startOpacity + (1 - startOpacity) * fillProgress
      : startOpacity * (1 - fillProgress);
    menuSurface.style.opacity = String(fillOpacity);
    // Switch ink at the contrast crossover without fading the header controls.
    mobileHeader.classList.toggle('menu-ink', fillOpacity > .55 && menuScale > .04);
    if (open) navigation.style.opacity = String(Math.max(0, (elapsed - travel) / fade));
    if (elapsed < duration) {
      menuFrame = requestAnimationFrame(frame);
    } else if (open) {
      menuSurface.style.removeProperty('transform');
      menuSurface.style.removeProperty('opacity');
      navigation.style.removeProperty('opacity');
      menuSurface.inert = false;
      if (document.activeElement === menuToggle) homeNav.focus({ preventScroll: true });
    } else finishMenuClose();
  }
  frame();
}

function finishMenuClose() {
  cancelAnimationFrame(menuFrame);
  menuScale = iconAngle = 0;
  topLine.setAttribute('transform', 'translate(0 -3)');
  bottomLine.setAttribute('transform', 'translate(0 3)');
  mobileHeader.classList.remove('menu-ink');
  main.classList.remove('menu-open');
  hairToy?.setSuspended(busy && nativeScroll.matches);
  stage.inert = false;
  menuSurface.removeAttribute('style');
  navigation.style.removeProperty('opacity');
  delete main.dataset.menuColor;
  resolveClose?.();
  menuClosing = resolveClose = undefined;
}

function setProjectMenu(open) {
  if (open === (menuToggle.getAttribute('aria-expanded') === 'true')) return menuClosing;
  cancelAnimationFrame(menuFrame);
  if (open) {
    if (!menuClosing) {
      menuColor = nextPlayColor(menuColor);
      menuSurface.style.backgroundColor = `var(--letter-${menuColor})`;
      main.dataset.menuColor = menuColor;
    }
    resolveClose?.();
    menuClosing = resolveClose = undefined;
    hairToy?.setSuspended(true);
    main.classList.add('menu-open');
    mobileHeader.classList.remove('is-scrolled-away');
    stage.inert = true;
    positionMenu();
  } else {
    navigation.style.opacity = '0';
    menuSurface.inert = true;
    menuToggle.focus({ preventScroll: true });
    menuClosing = new Promise(resolve => { resolveClose = resolve; });
  }
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'close menu' : 'menu');
  animateMenu(open);
  return menuClosing;
}
function positionMenu() {
  if (!main.classList.contains('menu-open')) return;
  menuSurface.style.top = `${window.scrollY}px`;
}
window.addEventListener('resize', positionMenu);
window.addEventListener('scroll', positionMenu, { passive: true });
menuToggle.addEventListener('click', () => {
  if (!busy) setProjectMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
});

function syncMobileHeader() {
  const active = nativeScroll.matches;
  setProjectMenu(false);
  if (menuClosing) finishMenuClose();
  // Keep the same links and handlers in both layouts.
  if (active && view === 'project') {
    menuSurface.append(navigation);
    homeNav.hidden = false;
    playNav?.removeAttribute('aria-current');
  } else if (navigation.parentElement === menuSurface) {
    homeNav.hidden = true;
    navBackdrop.after(navigation);
    if (view === 'project' && selected.project.section === 'play') playNav?.setAttribute('aria-current', 'page');
  }
  mobileHeader.hidden = !active;
  mobileHeader.classList.remove('is-scrolled-away');
  identity.inert = active && view !== 'home';
  mobileHeader.querySelector('.mobile-header-name').hidden = view === 'home' || view === 'project';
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
  mobileHeader.classList.toggle('over-content', lastHeaderScroll > 24);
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
  if (mobileHeader.hidden || main.classList.contains('menu-open')) return;
  const top = scrollPosition();
  mobileHeader.classList.toggle('over-content', top > 24);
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
function sizeNavBackdrop() {
  if (navigation.closest('main')) return;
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
let view = 'home';
let selected;
let busy = false;
let scrollTotal = 0;
let lastScroll = 0;
let lockedUntil = 0;
let navigationScrollDirection = 0;
let indexScroll = 0;
let transitionScroll;
let finishPageEntry;
// Each history entry owns its scroll position. The URL always wins on a fresh visit.
function readRoute(initial = false) {
  const path = location.pathname.replace(/\/$/, '');
  const project = allProjects.find(item => (projectPath(item) === path || item.legacyPath === path) && (playNav || !item.section));
  let saved = history.state;
  // A directory redirect on reload can discard history.state. Never apply
  // a tab's old scroll position to a fresh link, even to the same project.
  if (initial && !saved && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
    try {
      const previous = JSON.parse(sessionStorage.getItem('portfolio-view'));
      if (previous?.path === path) saved = previous;
    } catch {}
  }
  const list = saved?.view === 'work' || (playNav && saved?.view === 'play');
  const next = project ? 'project' : path === '/about' ? 'about' : !path && list ? saved.view : 'home';
  return { view: next, project, scrollTop: saved?.scrollTop || 0, indexScroll: saved?.indexScroll || 0 };
}

let pendingRoute;
function saveView() {
  if (busy || pendingRoute) return;
  history.replaceState({ view, scrollTop: scrollPosition(), indexScroll }, '');
}

function beginNavigation(next, project, restoring) {
  if (!restoring) {
    saveView();
    const path = viewPath(next, project);
    history.pushState({ view: next, scrollTop: 0, indexScroll }, '', path);
  }
  setTransitionBusy(true);
  return setProjectMenu(false);
}

function projectCard(project) {
  return (project.section === 'play' ? playGrid : grid).querySelector(`[data-project="${project.id}"]`);
}

function restoreView() {
  const { view: next, project, scrollTop: top, indexScroll: previous } = readRoute(true);
  indexScroll = previous;
  if (project) {
    selected = { project, card: projectCard(project) };
    title.textContent = project.title;
    setProjectMedia(project);
  }
  setView(next, false);
  // Static hosts serve directory indexes with a trailing slash.
  const path = viewPath(next, project);
  history.replaceState({ view, scrollTop: top, indexScroll }, '', path + location.search + location.hash);
  const restoredView = view;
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
  stage.style.setProperty('--stage-left-padding', `${left}px`);
  stage.style.setProperty('--stage-right-padding', `${right}px`);
  stage.style.setProperty('--work-top', `${bounds.height / 2 + Math.ceil((top - bounds.height / 2) / 24) * 24}px`);
  layoutWorkAssets();
  stage.hidden = wasHidden;
}

for (const project of allProjects) {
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
  const cardMedia = projectMedia(project);
  if (cardMedia.tagName === 'IMG') {
    const updateMask = () => {
      surface.style.setProperty('--work-mask', `url("${cardMedia.currentSrc || cardMedia.src}")`);
    };
    surface.style.setProperty('--work-mask-fit', cardMedia.style.objectFit || 'cover');
    cardMedia.addEventListener('load', updateMask);
    updateMask();
  }
  surface.append(media.present(cardMedia));
  box.append(surface);
  const slot = document.createElement('span');
  slot.className = 'work-slot';
  slot.append(box);
  const label = document.createElement('span');
  label.className = 'work-caption';
  if (project.summary) {
    const name = document.createElement('span');
    name.className = 'work-caption-name';
    name.textContent = project.title;
    const summary = document.createElement('span');
    summary.className = 'work-summary';
    summary.id = `work-summary-${project.id}`;
    summary.textContent = project.summary;
    label.append(name, summary);
    button.setAttribute('aria-describedby', summary.id);
  } else {
    label.textContent = project.title;
  }
  button.append(slot, label);
  if (project.detail) {
    const detail = document.createElement('span');
    detail.className = 'work-detail';
    detail.textContent = project.detail;
    button.append(detail);
  }
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'touch') playProjectSparkle(surface, reduced, project.id);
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
  const element = projectMedia(asset, false, 0, nativeScroll.matches);
  if (element.tagName === 'IMG') element.sizes = '(max-width: 800px) calc(100vw - 40px), 600px';
  const assetMedia = media.present(element);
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
  const card = createBitCard(frame, asset, assetIndex, syncVideos);
  figure.append(card);
  attachBitSparkle(figure, card, asset, reduced);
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
  main.style.removeProperty('--play-return-scroll');
  main.dataset.view = next;
  document.documentElement.dataset.view = next;
  document.documentElement.classList.toggle('play-detail', next === 'project' && selected?.project.section === 'play');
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
  if (next === 'work') nav.setAttribute('aria-current', 'page');
  if (next === 'play' || (next === 'project' && !nativeScroll.matches && selected.project.section === 'play')) playNav?.setAttribute('aria-current', 'page');
  if (next === 'about') aboutNav.setAttribute('aria-current', 'page');
  scrollTotal = 0;
  main.style.setProperty('--scroll-pressure', '0');
  extraControls.inert = next !== 'home';
  document.dispatchEvent(new Event('portfolio-view-change'));
  positionMobileControls();
  if (next === 'project' && selected?.project.id === 'hairtracker') hairToy?.start(busy && nativeScroll.matches);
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
  // Mobile snapshots no longer match the live stage's padding rule.
  if (nativeScroll.matches) copy.style.paddingTop = getComputedStyle(stage).paddingTop;
  copy.classList.add('page-snapshot');
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  const top = scrollPosition();
  const stickyGrid = document.documentElement.classList.contains('sticky-grid-test');
  if (stickyGrid) copy.style.setProperty('--snapshot-document-top', `${top}px`);
  main.append(copy);
  const bounds = copy.getBoundingClientRect();
  const content = document.createElement('div');
  for (const child of stage.children) {
    if (!child.hidden) content.append(child.cloneNode(true));
  }
  // cloneNode copies canvas dimensions but leaves the departing strand blank.
  const strand = content.querySelector('.hair-scene canvas');
  if (strand) {
    strand.getContext('2d').drawImage(stage.querySelector('.hair-scene canvas'), 0, 0);
    const intro = content.querySelector('.hair-scene > .play-subtitle');
    if (intro) intro.style.opacity = getComputedStyle(stage.querySelector('.hair-scene > .play-subtitle')).opacity;
  }
  content.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
  content.querySelectorAll('[hidden]').forEach((element) => element.remove());
  // Preserve embed layout without mounting a second live player.
  content.querySelectorAll('iframe').forEach((frame) => {
    const placeholder = document.createElement('div');
    placeholder.className = frame.className;
    placeholder.style.cssText = frame.style.cssText;
    frame.replaceWith(placeholder);
  });
  const originals = [...stage.querySelectorAll('video')].filter((video) => !video.closest('[hidden]'));
  content.querySelectorAll('video').forEach((video, i) => {
    const position = originals[i].getBoundingClientRect();
    const captureFrame = position.bottom > bounds.top && position.top < bounds.bottom;
    const poster = video.parentElement.querySelector('.video-stage-poster');
    video.replaceWith(freezeMedia(originals[i], { captureFrame }));
    poster?.remove();
  });
  const galleries = [...stage.querySelectorAll('.case-carousel-track')].filter((track) => !track.closest('[hidden]'));
  if (stickyGrid) {
    // Keep the visible slice in a non-scrolling paint clip while it moves.
    // Safari can expose content outside an overflow scroller during a transform.
    content.className = 'page-snapshot-content';
    content.style.top = `${-top}px`;
    copy.append(content);
  } else {
    copy.append(...content.childNodes);
  }
  copy.querySelectorAll('.case-carousel-track').forEach((track, i) => { track.scrollLeft = galleries[i].scrollLeft; });
  if (stickyGrid) return copy;
  if (nativeScroll.matches) {
    // A full-height snapshot can have less scroll room than the live page
    // when the toolbar is showing and the user is near the end of the page.
    const missing = top - (copy.scrollHeight - copy.clientHeight);
    if (missing > 0) {
      copy.style.paddingBottom = `calc(${getComputedStyle(copy).paddingBottom} + ${Math.ceil(missing)}px)`;
    }
  }
  copy.scrollTop = top;
  return copy;
}

async function prepareOutgoingPage() {
  const copy = snapshotPage();
  if (!copy || view !== 'work' || !nativeScroll.matches) return copy;
  // Paint the outgoing layer before replacing the live work list and its video.
  copy.style.willChange = 'transform';
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  return copy;
}

function pageSlideOffset(direction) {
  return nativeScroll.matches ? `calc(${direction} * var(--page-slide-height))` : `${direction * 100}%`;
}

function exitPage(copy, direction = -1, duration = 800) {
  if (!copy || reduced.matches) {
    copy?.remove();
    return Promise.resolve();
  }
  // Anchor the outgoing snapshot after the destination's scroll has been restored.
  // Safari can repaint its toolbar when a viewport-fixed snapshot appears.
  const stickyGrid = document.documentElement.classList.contains('sticky-grid-test');
  if (stickyGrid) {
    copy.style.setProperty('--snapshot-document-top', `${scrollPosition()}px`);
  }
  const offset = stickyGrid && nativeScroll.matches && direction > 0
    ? 'calc(var(--page-slide-height) + 60px)'
    : pageSlideOffset(direction);
  return copy.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${offset})` }],
    { duration, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' }).finished
    .catch(() => {}).finally(() => copy.remove());
}

async function slidePage(outgoing, direction = -1) {
  if (reduced.matches) return exitPage(outgoing, direction);
  // Slide the live Play list so Safari never swaps a snapshot for a short page.
  const incomingSnapshot = nativeScroll.matches && direction > 0 && view !== 'play' ? snapshotPage() : null;
  const incomingPage = incomingSnapshot || stage;
  if (incomingSnapshot) {
    incomingSnapshot.classList.add('page-snapshot-incoming');
    stage.style.visibility = 'hidden';
  }
  const options = { duration: 800, easing: 'cubic-bezier(.65,0,.25,1)' };
  const incoming = [{ transform: `translateY(${pageSlideOffset(-direction)})` }, { transform: 'translateY(0)' }];
  if (nativeScroll.matches && !incomingSnapshot) {
    // Use the same full-height slice for both pages, even while the toolbar moves.
    const bounds = stage.getBoundingClientRect();
    const bottom = `max(0px, calc(${bounds.bottom}px - var(--page-slide-height)))`;
    stage.style.clipPath = `inset(${Math.max(0, -bounds.top)}px 0 ${bottom} 0)`;
  }
  const entry = incomingPage.animate(incoming, incomingSnapshot ? { ...options, fill: 'both' } : options);
  const exit = exitPage(outgoing, direction);
  if (nativeScroll.matches) {
    const [outgoingAnimation] = outgoing?.getAnimations() || [];
    finishPageEntry = () => {
      entry.finish();
      outgoingAnimation?.finish();
    };
  }
  try {
    await Promise.allSettled([entry.finished, exit]);
  } finally {
    finishPageEntry = undefined;
    incomingSnapshot?.remove();
    stage.style.removeProperty('visibility');
    stage.style.removeProperty('clip-path');
  }
}

async function openProject(project, card, route) {
  if (busy || (!route && view !== (project.section || 'work'))) return;
  indexScroll = route?.indexScroll ?? scrollPosition();
  await beginNavigation('project', project, route);
  selected = { project, card };
  const box = card.querySelector('.work-box');
  box.querySelector('.work-sparkle')?.remove();
  const outgoing = view === 'home' ? null : await prepareOutgoingPage();
  title.textContent = project.title;
  setProjectMedia(project, box.querySelector('video')?.currentTime || 0);
  setView('project');
  setScrollPosition(route?.scrollTop ?? 0);
  transitionScroll = scrollPosition();
  await slidePage(outgoing);
  (hero.querySelector('.play-title') || title).focus({ preventScroll: true });
  setTransitionBusy(false);
  lockedUntil = performance.now() + 450;
  saveView();
}

async function goBack(focusReturn = false, route) {
  if (busy || view === 'home') return;
  const returningProject = view === 'project' && route?.view !== 'home';
  const destination = returningProject ? selected.project.section || 'work' : 'home';
  await beginNavigation(destination, null, route);
  if (returningProject) {
    const outgoing = snapshotPage();
    setView(destination);
    setScrollPosition(route?.scrollTop ?? indexScroll);
    transitionScroll = scrollPosition();
    // The short play list can hit its scroll limit as Safari retracts its
    // toolbar. Preserve the restored offset through the slide.
    if (destination === 'play' && nativeScroll.matches && transitionScroll > 0) {
      main.style.setProperty('--play-return-scroll', `${transitionScroll}px`);
    }
    await slidePage(outgoing, 1);
    if (focusReturn) selected.card.focus({ preventScroll: true });
    else if (article.contains(document.activeElement)) document.activeElement.blur();
  } else {
    await transitionHome(focusReturn);
  }
  setTransitionBusy(false);
  lockedUntil = performance.now() + (returningProject && nativeScroll.matches ? 250 : 850);
  saveView();
}

async function transitionHome(focusReturn = false) {
  const outgoing = snapshotPage();
  setView('home');
  transitionScroll = 0;
  await exitPage(outgoing, 1, 800);
  main.classList.remove('is-page-sliding');
  if (focusReturn) nav.focus({ preventScroll: true });
  else if (stage.contains(document.activeElement)) document.activeElement.blur();
}

async function showHome(event) {
  event.preventDefault();
  if (busy || view === 'home') return;
  await beginNavigation('home');
  await transitionHome();
  setTransitionBusy(false);
  lockedUntil = performance.now() + 850;
  saveView();
}
homeNav.addEventListener('click', showHome);
document.querySelectorAll('.home-link').forEach((link) => link.addEventListener('click', showHome));

async function showWork(next = 'work', route) {
  if (busy || view === next) return;
  const fromHome = view === 'home';
  await beginNavigation(next, null, route);
  const outgoing = fromHome ? null : await prepareOutgoingPage();
  if (!reduced.matches && fromHome) main.classList.add('is-page-sliding');
  setView(next);
  setScrollPosition(route?.scrollTop ?? 0);
  transitionScroll = scrollPosition();
  await slidePage(outgoing);
  main.classList.remove('is-page-sliding');
  setTransitionBusy(false);
  lockedUntil = performance.now() + 850;
  saveView();
}
nav.addEventListener('click', () => view === 'project' && selected.project.section !== 'play' ? goBack() : showWork());
playNav?.addEventListener('click', () => view === 'project' && selected.project.section === 'play' ? goBack() : showWork('play'));
aboutNav.addEventListener('click', () => showWork('about'));
document.querySelector('.project-back').addEventListener('click', () => goBack(true));
projectFooter.querySelector('a').addEventListener('click', (event) => {
  event.preventDefault();
  goBack(true);
});

function scrollIntent(delta) {
  const now = performance.now();
  if (busy) return;
  // The bottom edge already checks for a fresh wheel push or swipe.
  const towardPlay = view === 'work' && delta > 0 && playNav;
  if (!towardPlay && now < lockedUntil) {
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
  const threshold = towardPlay ? 48
    : view === 'home' || view === 'work' ? 90 : 180;
  if (Math.abs(scrollTotal) < threshold) return;
  navigationScrollDirection = Math.sign(scrollTotal);
  if (view === 'home' && scrollTotal > 0) showWork();
  else if (towardPlay) showWork('play');
  else if (view !== 'home' && scrollTotal < 0) goBack();
  scrollTotal = 0;
}

function usesNativeReadingScroll() {
  return nativeScroll.matches && view !== 'home';
}

function atWorkEnd() {
  if (view !== 'work' || !playNav) return false;
  const scroller = nativeScroll.matches ? document.documentElement : stage;
  return scrollPosition() + scroller.clientHeight >= scroller.scrollHeight - 1;
}

let lastReadingWheel = -Infinity;
let lastReadingDelta = 0;
window.addEventListener('wheel', (event) => {
  if (main.classList.contains('menu-open')) return;
  if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  if (busy) {
    if (!usesNativeReadingScroll()) event.preventDefault();
    return;
  }
  if (event.target.closest('.play-panel, .play-model-copy')) return;
  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
  if (view !== 'home' && delta > 0) {
    if (view !== 'work') return;
    // A fresh push can accelerate before the previous flick has coasted to a stop.
    const accelerating = delta >= lastReadingDelta + 3 && delta > lastReadingDelta * 1.25;
    if (!atWorkEnd() || (event.timeStamp - lastReadingWheel < 110 && !accelerating)) {
      lastReadingWheel = event.timeStamp;
      lastReadingDelta = delta;
      scrollTotal = 0;
      return;
    }
    lastReadingWheel = -Infinity;
  } else if (view !== 'home' && scrollPosition() > 1) return;
  if (!nativeScroll.matches || view === 'home') event.preventDefault();
  scrollIntent(delta);
}, { passive: false });

let touchY;
let touchStartX;
let touchStartY;
let touchStartedAtTop;
let touchStartedAtEnd;
function setTransitionBusy(active) {
  busy = active;
  hairToy?.setSuspended(nativeScroll.matches && (busy || main.classList.contains('menu-open')));
  if (!active && pendingRoute) queueMicrotask(followHistory);
  transitionScroll = active ? scrollPosition() : undefined;
  document.documentElement.classList.toggle('is-navigating', active);
  touchY = undefined;
}

window.addEventListener('touchstart', (event) => {
  if (busy || event.target.closest('.bottom-nav, .identity-controls, .mobile-ball-controls, .mobile-header, .play-project, .case-carousel-track')) { touchY = undefined; return; }
  touchY = event.touches.length === 1 ? event.touches[0].clientY : undefined;
  touchStartX = event.touches[0]?.clientX;
  touchStartY = touchY;
  touchStartedAtTop = scrollPosition() <= 1;
  touchStartedAtEnd = atWorkEnd();
  scrollTotal = 0;
}, { passive: true });
window.addEventListener('touchmove', (event) => {
  if (busy && event.touches.length === 1) {
    if (!usesNativeReadingScroll() && event.cancelable) event.preventDefault();
    return;
  }
  if (touchY === undefined || event.touches.length !== 1 || event.target.closest('.bottom-nav, .identity-controls, .mobile-ball-controls, .mobile-header, .play-project')) return;
  const y = event.touches[0].clientY;
  const delta = touchY - y;
  touchY = y;
  if (view !== 'home' && (nativeScroll.matches || touchStartedAtEnd)) {
    const down = y - touchStartY;
    const across = Math.abs(event.touches[0].clientX - touchStartX);
    if (down > 6 || across > Math.max(6, Math.abs(down))) touchStartedAtEnd = false;
    if (down < -6 || across > Math.max(6, Math.abs(down)) || scrollPosition() > 1) {
      touchStartedAtTop = false;
    }
    return;
  }
  if (view !== 'home' && (delta > 0 || scrollPosition() > 1)) return;
  if (event.cancelable) event.preventDefault();
  scrollIntent(delta * 1.6);
}, { passive: false });
window.addEventListener('touchend', (event) => {
  if (touchY !== undefined && view !== 'home') {
    // Decide after the finger lifts so reading swipes stay native and the
    // browser is no longer dragging the document when the slide begins.
    const touch = event.changedTouches[0];
    const down = touch.clientY - touchStartY;
    const across = Math.abs(touch.clientX - touchStartX);
    if (down < -across && touchStartedAtEnd && atWorkEnd()) scrollIntent(-down * 1.6);
    else if (down > across && nativeScroll.matches && touchStartedAtTop && scrollPosition() <= 1) scrollIntent(-down * 1.6);
  }
  touchY = undefined;
}, { passive: true });
window.addEventListener('touchcancel', () => { touchY = undefined; }, { passive: true });
window.addEventListener('keydown', (event) => {
  if (main.classList.contains('menu-open')) {
    if (event.key === 'Escape') { event.preventDefault(); setProjectMenu(false); }
    return;
  }
  if (event.target.closest('.metaball-painting') || event.target.closest('input, textarea, select') || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'Escape') { event.preventDefault(); goBack(true); }
  if (view === 'home' && ['ArrowDown', 'PageDown', ' '].includes(event.key) && event.target === document.body) {
    event.preventDefault(); showWork();
  } else if (!event.repeat && ['ArrowDown', 'PageDown'].includes(event.key) && atWorkEnd()) {
    event.preventDefault(); showWork('play');
  } else if (view !== 'home' && scrollPosition() <= 1 && ['PageUp', 'ArrowUp'].includes(event.key)) {
    event.preventDefault(); goBack(true);
  }
});
// Finish an in-flight slide before following the latest Back/Forward request.
function followHistory() {
  if (busy || !pendingRoute) return;
  const route = pendingRoute;
  pendingRoute = undefined;
  if (route.view === view && route.project === (view === 'project' ? selected.project : undefined)) {
    indexScroll = route.indexScroll;
    setScrollPosition(route.scrollTop);
  } else if (route.project) {
    openProject(route.project, projectCard(route.project), route);
  } else if (route.view === 'home' || (view === 'project' && route.view === (selected.project.section || 'work'))) {
    goBack(true, route);
  } else {
    showWork(route.view, route);
  }
}
window.addEventListener('popstate', () => {
  pendingRoute = readRoute();
  followHistory();
});
alignWorkToGrid();
restoreView();
let saveTimer;
function onPageScroll() {
  // Home is a gesture-controlled scene; don't scroll into empty document space.
  if (view === 'home' && scrollPosition() > .5) { setScrollPosition(0); return; }
  if (busy && transitionScroll !== undefined && Math.abs(scrollPosition() - transitionScroll) > .5) {
    if (usesNativeReadingScroll()) {
      // A reading gesture takes priority over the remaining slide animation.
      finishPageEntry?.();
    } else {
      setScrollPosition(transitionScroll);
      return;
    }
  }
  if (!busy && view === 'play' && scrollPosition() <= 1) main.style.removeProperty('--play-return-scroll');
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
window.addEventListener('pagehide', () => {
  saveView();
  try {
    sessionStorage.setItem('portfolio-view', JSON.stringify({ ...history.state, path: location.pathname }));
  } catch {}
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveView();
});
window.addEventListener('resize', alignWorkToGrid);

document.addEventListener('portfolio-typography-change', () => requestAnimationFrame(alignWorkToGrid));
