import { ballOptions, setBallOption, variableSizingAvailable } from './ball-settings.js?v=8';

const icons = {
  circle: '<circle cx="12" cy="12" r="9" />',
  sizes: '<circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="1" />',
  clock: '<circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" />',
  gradient: '<circle cx="12" cy="12" r="9" /><path d="M7 5v14m3-16v18m3-18v18m3-17v16m3-13v10" opacity=".45" />',
  overlay: '<circle cx="9" cy="12" r="7" /><circle cx="15" cy="12" r="7" fill="currentColor" fill-opacity=".2" />',
  free: '<circle cx="12" cy="12" r="3" /><path d="M12 2v4m0 12v4M2 12h4m12 0h4" />',
  grid: '<path d="M5 2v6M2 5h6m11-3v6m-3-3h6M5 16v6m-3-3h6m11-3v6m-3-3h6" /><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />',
};
const controls = [
  { key: 'variableSize', icons: ['circle', 'sizes'], labels: ['fixed size', 'hold to grow'], title: 'variable ball size' },
  { key: 'countLimited', icons: ['clock', 'clock'], labels: ['auto disappear', 'ball limit'], title: 'limit the number of balls instead of automatically removing them' },
  { key: 'overlay', icons: ['gradient', 'overlay'], labels: ['gradient', 'overlay'], title: 'clean translucent color instead of the original color blend' },
  { key: 'snap', icons: ['free', 'grid'], labels: ['free placement', 'snap to ×'], title: 'snap ball centers to the darker × marks' },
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
const container = document.querySelector('.ball-controls');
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
    if (control.key === 'countLimited' && enabled) label = `${ballOptions.ballLimit} balls`;
    button.setAttribute('aria-checked', String(enabled));
    button.querySelector('.control-tooltip').textContent = label;
    icon.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[control.icons[Number(enabled)]]}</svg>`;
  }
  button.addEventListener('click', () => setBallOption(control.key, !ballOptions[control.key]));
  icon.addEventListener('click', () => button.click());
  document.addEventListener('portfolio-ball-options-change', update);
  if (control.key === 'variableSize') touchSizing.addEventListener('change', update);
  update();
  unit.append(icon, button);
  if (control.key === 'countLimited') makeCountDial(unit, icon);
  container.append(unit);
}
