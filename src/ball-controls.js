import { ballOptions, setBallOption, coarsePointerQuery, variableSizingAvailable, noiseOpacity, setNoiseOpacity, noiseRefreshRate, hasCustomNoiseParameters, resetBallOptions } from './ball-settings.js?v=26';

const pebbleOutline = 'M22.9265 12C22.4508 16.9459 17.7334 21 11.9632 21C5.27106 21 1 19.3706 1 14.4C1 11.1308 3.25137 8.46657 7.19822 8.40123C7.29656 8.3996 7.39873 8.39296 7.49561 8.37598C11.3729 7.69616 10.8809 3.59254 16.5793 3C20.6184 3 23.5035 6 22.9265 12Z';
const textureDots = '<path stroke-width="2" d="M8 4.5h.01M12 3.5h.01M16 4.5h.01M5 7.5h.01M9 8h.01M13 8h.01M3.5 12h.01M8 12h.01M4.5 16h.01" />';
const playOutline = 'M4.75 6.00481V18.9952C4.75 20.5348 6.41667 21.497 7.75 20.7272L19 14.2321C20.3333 13.4623 20.3333 11.5377 19 10.7679L7.75 4.27276C6.41667 3.50296 4.75 4.46521 4.75 6.00481Z';

const icons = {
  circle: '<circle cx="12" cy="12" r="9" />',
  sizes: '<circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="1" />',
  clock: '<circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" />',
  rangefinder: `<g transform="translate(1 2.5)" fill="currentColor" stroke="none">
    <path d="M21.1025 2.00488C21.6067 2.05621 22 2.48232 22 3V16C22 16.5177 21.6067 16.9438 21.1025 16.9951L21 17H15.4707C15.8693 16.5548 16.2017 16.0498 16.4541 15.5H20.5V3.5H1.5V15.5H5.5459C5.79832 16.0498 6.13071 16.5548 6.5293 17H1C0.482323 17 0.0562145 16.6067 0.00488281 16.1025L0 16V3C0 2.44772 0.447715 2 1 2H21L21.1025 2.00488Z" />
    <path d="M15.5 13C15.5 10.5147 13.4853 8.5 11 8.5C8.51472 8.5 6.5 10.5147 6.5 13C6.5 15.4853 8.51472 17.5 11 17.5V19C7.68629 19 5 16.3137 5 13C5 9.68629 7.68629 7 11 7C14.3137 7 17 9.68629 17 13C17 16.3137 14.3137 19 11 19V17.5C13.4853 17.5 15.5 15.4853 15.5 13Z" />
    <path d="M1.5 1C1.5 0.447715 1.94772 0 2.5 0H6.5C7.05228 0 7.5 0.447715 7.5 1V3.5H1.5V1Z" />
    <path d="M16 1.5C16 0.947715 16.4477 0.5 17 0.5H21C21.5523 0.5 22 0.947715 22 1.5V3.5H16V1.5Z" />
    <path d="M1.5 6H20.5V7.5H1.5V6Z" />
  </g>`,
  pebble: `<g>
    <clipPath id="pebble-stroke-clip"><path d="${pebbleOutline}" /></clipPath>
    <path d="${pebbleOutline}" stroke-width="3" clip-path="url(#pebble-stroke-clip)" />
  </g>`,
  liquid: '<path d="M6 5.5c2.1 0 2.7 1.4 4.2 1.4 1.4 0 2.6-1.4 5.3-1.4a7.5 7.5 0 1 1-6.8 10.7c-.7-1.4-1.4-1.7-2.7-1.7a4.5 4.5 0 0 1 0-9Z" /><path d="M4 8v4m3-4.5v5m3-4v6m3-7v11m3-11v11m3-10v9" opacity=".45" />',
  overlap: '<circle cx="9" cy="12" r="7" /><circle cx="15" cy="12" r="7" fill="currentColor" fill-opacity=".2" />',
  free: '<circle cx="12" cy="12" r="3" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3" />',
  grid: '<path d="M5 2v6M2 5h6m11-3v6m-3-3h6M5 16v6m-3-3h6m11-3v6m-3-3h6" /><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />',
  still: `<clipPath id="pause-stroke-clip">
      <rect x="5" y="4" width="6" height="16" rx="1" />
      <rect x="13" y="4" width="6" height="16" rx="1" />
    </clipPath>
    <g stroke-width="3" clip-path="url(#pause-stroke-clip)">
      <rect x="5" y="4" width="6" height="16" rx="1" />
      <rect x="13" y="4" width="6" height="16" rx="1" />
    </g>`,
  play: `<clipPath id="play-stroke-clip"><path d="${playOutline}" /></clipPath>
    <path d="${playOutline}" stroke-width="3" clip-path="url(#play-stroke-clip)" />`,
  textureOverlay: `${textureDots}<path d="M19.36 7.75A8.5 8.5 0 0 1 7.75 19.36" />`,
  textureMask: '<path stroke-width="2" d="M12 3.5h.01M16.25 4.64h.01M19.36 7.75h.01M20.5 12h.01M19.36 16.25h.01M16.25 19.36h.01M12 20.5h.01M7.75 19.36h.01M4.64 16.25h.01M3.5 12h.01M4.64 7.75h.01M7.75 4.64h.01" />',
};
const controls = [
  { key: 'variableSize', icons: ['circle', 'sizes'], labels: ['fixed size', 'hold to grow'], title: 'variable ball size' },
  { key: 'countLimited', icons: ['clock', 'clock'], labels: ['timer', '# limit'], title: 'limit the number of balls instead of automatically removing them' },
  { key: 'overlay', icons: ['liquid', 'overlap'], labels: ['liquid', 'overlap'], title: 'overlap mode' },
  { key: 'snap', icons: ['free', 'grid'], labels: ['free placement', 'snap to ×'], title: 'snap ball centers to the darker × marks' },
  { key: 'particles', icons: ['rangefinder', 'pebble'], labels: ['grain', 'pebble'], title: 'pebble noise' },
  { key: 'noiseAnimated', icons: ['still', 'play'], labels: ['still noise', 'animated noise'], title: 'animate noise' },
  { key: 'noiseMask', icons: ['textureOverlay', 'textureMask'], labels: ['noise overlay', 'noise mask'], title: 'use noise as a mask' },
];

const currentTheme = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
const opacityKey = () => ballOptions.particles ? 'pebbleOpacity' : 'grainOpacity';
const dials = {
  countLimited: {
    options: ['countLimited', 'ballLimit'],
    active: () => ballOptions.countLimited, label: () => 'ball limit', min: 1, max: 20, pixels: 8,
    read: () => ballOptions.ballLimit, write: (value) => setBallOption('ballLimit', value),
  },
  particles: {
    options: ['particles', 'noiseMask', 'overlay', 'grainOpacity', 'pebbleOpacity', 'noiseDensity'],
    followsTheme: true,
    active: () => true,
    label: () => ballOptions.noiseMask ? 'noise density' : ballOptions.particles ? 'pebble opacity' : 'grain opacity',
    min: 0, max: 100, pixels: 1, suffix: '%', onIcon: true,
    read: () => ballOptions.noiseMask ? ballOptions.noiseDensity : noiseOpacity(opacityKey(), currentTheme()),
    write: (value) => {
      if (ballOptions.noiseMask) setBallOption('noiseDensity', value);
      else setNoiseOpacity(opacityKey(), currentTheme(), value);
    },
  },
  noiseAnimated: {
    options: ['noiseAnimated', 'noiseFPS'],
    active: () => ballOptions.noiseAnimated, label: () => 'noise refresh rate',
    min: 2, max: 16, pixels: 8, suffix: ' fps', onIcon: true,
    read: noiseRefreshRate, write: (value) => setBallOption('noiseFPS', value),
  },
};

function onBallOptionsChange(options, update) {
  document.addEventListener('portfolio-ball-options-change', ({ detail }) => {
    if (detail.keys.some((key) => options.includes(key))) update();
  });
}

function makeDial(unit, icon, { active, label, min, max, pixels, suffix = '', onIcon, read, write, options, followsTheme }) {
  const dial = onIcon ? icon : document.createElement('span');
  if (!onIcon) dial.className = 'count-dial';
  const valueLabel = onIcon ? document.createElement('span') : dial;
  if (onIcon) {
    valueLabel.className = 'noise-value';
    valueLabel.setAttribute('aria-hidden', 'true');
    unit.append(valueLabel);
  } else unit.append(dial);
  dial.setAttribute('aria-valuemin', String(min));
  dial.setAttribute('aria-valuemax', String(max));
  const input = document.createElement('input');
  input.className = 'count-input';
  input.type = 'number';
  input.inputMode = 'numeric';
  input.min = String(min);
  input.max = String(max);
  input.step = '1';
  input.hidden = true;
  unit.append(input);
  let editing = false;
  let drag;
  let dragged = false;
  let pointerType;
  function update() {
    const available = active();
    const value = Math.round(read());
    if (onIcon) {
      icon.hidden = editing;
      icon.classList.toggle('noise-dial', available);
      icon.setAttribute('aria-hidden', String(!available));
    } else {
      icon.hidden = available;
      dial.hidden = !available || editing;
    }
    valueLabel.hidden = !available || editing;
    valueLabel.textContent = `${value}${suffix}`;
    dial.tabIndex = available ? 0 : -1;
    if (available) dial.setAttribute('role', 'spinbutton');
    else dial.removeAttribute('role');
    dial.setAttribute('aria-label', `${label()}, drag up or down or double click to edit`);
    dial.setAttribute('aria-valuenow', String(value));
    dial.setAttribute('aria-valuetext', `${value}${suffix}`);
    input.setAttribute('aria-label', `${label()}, ${min} to ${max}`);
  }
  function edit() {
    if (!active()) return;
    editing = true;
    unit.classList.add('is-editing');
    update();
    input.hidden = false;
    input.value = String(Math.round(read()));
    input.focus();
    input.select();
  }
  function finish(commit) {
    if (!editing) return;
    editing = false;
    unit.classList.remove('is-editing');
    if (commit && input.value.trim() && Number.isFinite(input.valueAsNumber)) {
      write(input.valueAsNumber);
    }
    input.hidden = true;
    update();
  }
  dial.addEventListener('pointerdown', (event) => {
    if (!active() || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    drag = { id: event.pointerId, y: event.clientY, value: Math.round(read()) };
    pointerType = event.pointerType;
    dragged = false;
    unit.classList.add('is-dialing');
    dial.setPointerCapture(event.pointerId);
  });
  dial.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    event.stopPropagation();
    const distance = drag.y - event.clientY;
    if (Math.abs(distance) >= 4) dragged = true;
    if (!dragged) return;
    const stepDistance = pointerType === 'touch' ? pixels * 2 : pixels;
    const value = Math.min(max, Math.max(min, drag.value + Math.round(distance / stepDistance)));
    if (value !== Math.round(read())) write(value);
  });
  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    unit.classList.remove('is-dialing');
    if (dial.hasPointerCapture(event.pointerId)) dial.releasePointerCapture(event.pointerId);
  }
  dial.addEventListener('pointerup', endDrag);
  dial.addEventListener('pointercancel', endDrag);
  dial.addEventListener('lostpointercapture', endDrag);
  if (onIcon) dial.addEventListener('click', (event) => {
    if (event.detail && (event.pointerType || pointerType) === 'touch' && !dragged) edit();
  });
  dial.addEventListener('dblclick', (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!dragged) edit();
  });
  dial.addEventListener('keydown', (event) => {
    const adjustments = { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 };
    if (event.key in adjustments) {
      event.preventDefault(); event.stopPropagation();
      write(Math.round(read()) + adjustments[event.key]);
    } else if (event.key === 'Enter') {
      event.preventDefault(); event.stopPropagation(); edit();
    }
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter' || event.key === 'Escape') {
      event.preventDefault();
      finish(event.key === 'Enter');
      dial.focus();
    }
  });
  input.addEventListener('blur', () => finish(true));
  onBallOptionsChange(options, () => {
    if (!active() && editing) finish(false);
    update();
  });
  if (followsTheme) document.addEventListener('portfolio-theme-change', update);
  update();
}

const touchSizing = matchMedia('(max-width: 800px), (pointer: coarse)');
const coarsePointer = matchMedia(coarsePointerQuery);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const container = document.querySelector('.ball-controls');
let activeTooltip;

function hideMobileTooltip() {
  activeTooltip?.cancel();
  activeTooltip = undefined;
}

function flashMobileTooltip(tooltip) {
  hideMobileTooltip();
  if (!touchSizing.matches || container.closest('main').dataset.view !== 'home') return;
  activeTooltip = tooltip.animate([
    { opacity: 1 },
    { opacity: 1, offset: .65, easing: reducedMotion.matches ? 'steps(1, end)' : 'ease-out' },
    { opacity: 0 },
  ], { duration: 1300 });
}

document.addEventListener('portfolio-view-change', hideMobileTooltip);
touchSizing.addEventListener('change', hideMobileTooltip);

for (const control of controls) {
  const unit = document.createElement('div');
  unit.className = 'ball-control-unit';
  unit.dataset.ballOption = control.key;
  const icon = document.createElement('span');
  icon.className = 'control-icon';
  icon.setAttribute('aria-hidden', 'true');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'theme-switch ball-control';
  button.dataset.ballOption = control.key;
  button.setAttribute('aria-label', control.title);
  button.setAttribute('role', 'switch');
  button.innerHTML = '<span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span><span class="control-tooltip" aria-hidden="true"></span>';
  const tooltip = button.querySelector('.control-tooltip');
  function update() {
    if (control.key === 'variableSize') {
      unit.hidden = !variableSizingAvailable();
      if (unit.hidden && ballOptions.variableSize) {
        setBallOption('variableSize', false);
        return;
      }
    }
    const enabled = ballOptions[control.key];
    const label = control.labels[Number(enabled)];
    button.setAttribute('aria-checked', String(enabled));
    tooltip.textContent = label;
    icon.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[control.icons[Number(enabled)]]}</svg>`;
  }
  button.addEventListener('click', () => {
    setBallOption(control.key, !ballOptions[control.key]);
    flashMobileTooltip(tooltip);
  });
  const dial = dials[control.key];
  icon.addEventListener('click', () => {
    if (!dial?.onIcon || !dial.active()) button.click();
  });
  onBallOptionsChange([control.key], update);
  if (control.key === 'variableSize') coarsePointer.addEventListener('change', update);
  update();
  unit.append(icon, button);
  if (dial) makeDial(unit, icon, dial);
  container.append(unit);
}

const resetUnit = document.createElement('div');
resetUnit.className = 'ball-control-unit reset-control-unit';
const resetButton = document.createElement('button');
resetButton.type = 'button';
resetButton.className = 'theme-switch ball-control';
resetButton.setAttribute('aria-label', 'reset ball and noise settings');
resetButton.textContent = 'reset';
resetUnit.append(resetButton);

function placeResetControl() {
  if (touchSizing.matches) container.append(resetUnit);
  else container.prepend(resetUnit);
}

function updateResetControl() {
  resetUnit.hidden = !hasCustomNoiseParameters();
}

resetButton.addEventListener('click', () => {
  const neighbor = touchSizing.matches ? resetUnit.previousElementSibling : resetUnit.nextElementSibling;
  resetBallOptions();
  neighbor?.querySelector('.ball-control')?.focus({ preventScroll: true });
});
document.addEventListener('portfolio-ball-options-change', updateResetControl);
touchSizing.addEventListener('change', placeResetControl);
placeResetControl();
updateResetControl();
