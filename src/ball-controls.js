import { ballOptions, setBallOption, variableSizingAvailable } from './ball-settings.js?v=12';

const pebbleOutline = 'M22.9265 12C22.4508 16.9459 17.7334 21 11.9632 21C5.27106 21 1 19.3706 1 14.4C1 11.1308 3.25137 8.46657 7.19822 8.40123C7.29656 8.3996 7.39873 8.39296 7.49561 8.37598C11.3729 7.69616 10.8809 3.59254 16.5793 3C20.6184 3 23.5035 6 22.9265 12Z';

const icons = {
  circle: '<circle cx="12" cy="12" r="9" />',
  sizes: '<circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="1" />',
  clock: '<circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" />',
  rangefinder: `<g fill="currentColor" stroke="none">
    <path d="M17 14.7667C17 12.263 15.0102 10.2333 12.5556 10.2333C10.101 10.2333 8.11111 12.263 8.11111 14.7667C8.11111 17.2704 10.101 19.3 12.5556 19.3V21C9.18048 21 6.44444 18.2092 6.44444 14.7667C6.44444 11.3241 9.18048 8.53333 12.5556 8.53333C15.9306 8.53333 18.6667 11.3241 18.6667 14.7667C18.6667 18.2092 15.9306 21 12.5556 21V19.3C15.0102 19.3 17 17.2704 17 14.7667Z" />
    <path d="M22 18.7333L21.9946 18.8495C21.9375 19.4209 21.4641 19.8667 20.8889 19.8667H16.0668C16.7035 19.4098 17.2502 18.8325 17.676 18.1667H20.3333V10.2333H16.7472C15.6529 9.18025 14.1788 8.53333 12.5556 8.53333C10.9323 8.53333 9.45824 9.18025 8.36393 10.2333H3.66667V18.1667H7.43511C7.86095 18.8325 8.40763 19.4098 9.04427 19.8667H3.11111C2.53592 19.8667 2.06246 19.4209 2.00543 18.8495L2 18.7333V8.53333H22V18.7333Z" />
    <path d="M20.8889 5.7C21.5025 5.7 22 6.20741 22 6.83333V10.2333H16.7472C15.6529 9.18025 14.1788 8.53333 12.5556 8.53333C10.9323 8.53333 9.45824 9.18025 8.36393 10.2333H2V6.83333C2 6.20741 2.49746 5.7 3.11111 5.7H20.8889ZM3.66667 7.4V8.53333H20.3333V7.4H3.66667Z" />
    <path d="M3.11111 5.13333C3.11111 4.50741 3.60857 4 4.22222 4H7.55556C8.16921 4 8.66667 4.50741 8.66667 5.13333V6.26667C8.66667 6.89259 8.16921 7.4 7.55556 7.4H4.22222C3.60857 7.4 3.11111 6.89259 3.11111 6.26667V5.13333Z" />
    <path d="M17.5556 6.26667C17.5556 5.64074 18.053 5.13333 18.6667 5.13333H20.8889C21.5025 5.13333 22 5.64074 22 6.26667C22 6.89259 21.5025 7.4 20.8889 7.4H18.6667C18.053 7.4 17.5556 6.89259 17.5556 6.26667Z" />
  </g>`,
  pebble: `<g>
    <clipPath id="pebble-stroke-clip"><path d="${pebbleOutline}" /></clipPath>
    <path d="${pebbleOutline}" stroke-width="3" clip-path="url(#pebble-stroke-clip)" />
  </g>`,
  liquid: '<path d="M6 5.5c2.1 0 2.7 1.4 4.2 1.4 1.4 0 2.6-1.4 5.3-1.4a7.5 7.5 0 1 1-6.8 10.7c-.7-1.4-1.4-1.7-2.7-1.7a4.5 4.5 0 0 1 0-9Z" /><path d="M4 8v4m3-4.5v5m3-4v6m3-7v11m3-11v11m3-10v9" opacity=".45" />',
  overlap: '<circle cx="9" cy="12" r="7" /><circle cx="15" cy="12" r="7" fill="currentColor" fill-opacity=".2" />',
  free: '<circle cx="12" cy="12" r="3" /><path d="M12 2v4m0 12v4M2 12h4m12 0h4" />',
  grid: '<path d="M5 2v6M2 5h6m11-3v6m-3-3h6M5 16v6m-3-3h6m11-3v6m-3-3h6" /><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />',
};
const controls = [
  { key: 'variableSize', icons: ['circle', 'sizes'], labels: ['fixed size', 'hold to grow'], title: 'variable ball size' },
  { key: 'countLimited', icons: ['clock', 'clock'], labels: ['timer', '# limit'], title: 'limit the number of balls instead of automatically removing them' },
  { key: 'overlay', icons: ['liquid', 'overlap'], labels: ['liquid', 'overlap'], title: 'overlap mode' },
  { key: 'snap', icons: ['free', 'grid'], labels: ['free placement', 'snap to ×'], title: 'snap ball centers to the darker × marks' },
  { key: 'particles', icons: ['rangefinder', 'pebble'], labels: ['grain', 'pebble'], title: 'pebble noise' },
];

function makeCountDial(unit, icon) {
  const dial = document.createElement('span');
  dial.className = 'count-dial';
  dial.setAttribute('aria-label', 'ball limit; drag up or down, or double click to edit');
  dial.setAttribute('aria-valuemin', '1');
  dial.setAttribute('aria-valuemax', '20');
  const input = document.createElement('input');
  input.className = 'count-input';
  input.type = 'number';
  input.inputMode = 'numeric';
  input.min = '1';
  input.max = '20';
  input.step = '1';
  input.setAttribute('aria-label', 'ball limit, 1 to 20');
  input.hidden = true;
  unit.append(dial, input);
  let editing = false;
  let drag;
  let dragged = false;
  function update() {
    icon.hidden = ballOptions.countLimited;
    dial.hidden = !ballOptions.countLimited || editing;
    dial.textContent = String(ballOptions.ballLimit);
    dial.tabIndex = ballOptions.countLimited ? 0 : -1;
    dial.setAttribute('role', 'spinbutton');
    dial.setAttribute('aria-valuenow', String(ballOptions.ballLimit));
  }
  function edit() {
    if (!ballOptions.countLimited) return;
    editing = true;
    unit.classList.add('is-editing');
    dial.hidden = true;
    input.hidden = false;
    input.value = String(ballOptions.ballLimit);
    input.focus();
    input.select();
  }
  function finish(commit) {
    if (!editing) return;
    editing = false;
    unit.classList.remove('is-editing');
    if (commit && input.value.trim() && Number.isFinite(input.valueAsNumber)) {
      setBallOption('ballLimit', input.valueAsNumber);
    }
    input.hidden = true;
    update();
  }
  dial.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    drag = { id: event.pointerId, y: event.clientY, value: ballOptions.ballLimit };
    dragged = false;
    dial.setPointerCapture(event.pointerId);
  });
  dial.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    event.stopPropagation();
    const distance = drag.y - event.clientY;
    if (Math.abs(distance) >= 4) dragged = true;
    if (!dragged) return;
    const value = Math.min(20, Math.max(1, drag.value + Math.round(distance / 8)));
    if (value !== ballOptions.ballLimit) setBallOption('ballLimit', value);
  });
  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    if (dial.hasPointerCapture(event.pointerId)) dial.releasePointerCapture(event.pointerId);
  }
  dial.addEventListener('pointerup', endDrag);
  dial.addEventListener('pointercancel', endDrag);
  dial.addEventListener('dblclick', (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!dragged) edit();
  });
  dial.addEventListener('keydown', (event) => {
    const adjustments = { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 };
    if (event.key in adjustments) {
      event.preventDefault(); event.stopPropagation();
      setBallOption('ballLimit', ballOptions.ballLimit + adjustments[event.key]);
    } else if (event.key === 'Enter') {
      event.preventDefault(); event.stopPropagation(); edit();
    }
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter' || event.key === 'Escape') {
      event.preventDefault();
      finish(event.key === 'Enter');
      input.blur();
    }
  });
  input.addEventListener('blur', () => finish(true));
  document.addEventListener('portfolio-ball-options-change', () => {
    if (!ballOptions.countLimited && editing) finish(false);
    update();
  });
  update();
}

const touchSizing = matchMedia('(max-width: 800px), (pointer: coarse)');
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
    let label = control.labels[Number(enabled)];
    if (control.key === 'variableSize') {
      if (enabled && touchSizing.matches) label = 'touch size';
      button.setAttribute('aria-label', touchSizing.matches ? 'use touch area for ball size' : control.title);
    }
    button.setAttribute('aria-checked', String(enabled));
    tooltip.textContent = label;
    icon.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[control.icons[Number(enabled)]]}</svg>`;
  }
  button.addEventListener('click', () => {
    setBallOption(control.key, !ballOptions[control.key]);
    flashMobileTooltip(tooltip);
  });
  icon.addEventListener('click', () => button.click());
  document.addEventListener('portfolio-ball-options-change', update);
  if (control.key === 'variableSize') touchSizing.addEventListener('change', update);
  update();
  unit.append(icon, button);
  if (control.key === 'countLimited') makeCountDial(unit, icon);
  container.append(unit);
}
