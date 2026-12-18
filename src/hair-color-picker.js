function fromHex(hex) {
  const [red, green, blue] = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const value = Math.max(red, green, blue);
  const range = value - Math.min(red, green, blue);
  let hue = 0;
  if (range) {
    if (value === red) hue = (green - blue) / range;
    else if (value === green) hue = (blue - red) / range + 2;
    else hue = (red - green) / range + 4;
  }
  return { hue: (hue * 60 + 360) % 360, saturation: value ? range / value : 0, value };
}

function toHex({ hue, saturation, value }) {
  const channel = (offset) => {
    const k = (offset + hue / 60) % 6;
    const level = value - value * saturation * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(255 * level).toString(16).padStart(2, '0');
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}

export function bindHairColorPicker(dialog, preview, finish) {
  const field = dialog.querySelector('.hair-color-field');
  const slider = dialog.querySelector('input');
  const eyedropper = dialog.querySelector('.hair-eyedropper');
  const clamp = (value) => Math.max(0, Math.min(1, value));
  let initial;
  let draft;
  let sampling;
  let pressedOutside = false;

  function render() {
    const color = toHex(draft);
    field.style.setProperty('--color-hue', draft.hue);
    field.style.setProperty('--color-x', `${draft.saturation * 100}%`);
    field.style.setProperty('--color-y', `${(1 - draft.value) * 100}%`);
    field.style.setProperty('--color-preview', color);
    slider.value = draft.hue;
    preview(color);
  }

  function move(event) {
    const bounds = field.getBoundingClientRect();
    draft.saturation = clamp((event.clientX - bounds.left) / bounds.width);
    draft.value = 1 - clamp((event.clientY - bounds.top) / bounds.height);
    render();
  }

  field.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    field.focus({ preventScroll: true });
    field.setPointerCapture(event.pointerId);
    move(event);
  });
  field.addEventListener('pointermove', (event) => {
    if (field.hasPointerCapture(event.pointerId)) move(event);
  });
  field.addEventListener('keydown', (event) => {
    const step = event.shiftKey ? .1 : .02;
    switch (event.key) {
      case 'ArrowLeft': draft.saturation = clamp(draft.saturation - step); break;
      case 'ArrowRight': draft.saturation = clamp(draft.saturation + step); break;
      case 'ArrowUp': draft.value = clamp(draft.value + step); break;
      case 'ArrowDown': draft.value = clamp(draft.value - step); break;
      default: return;
    }
    event.preventDefault();
    render();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') event.stopPropagation();
  });
  function outsideDialog(event) {
    const bounds = dialog.getBoundingClientRect();
    return event.target === dialog && (
      event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom
    );
  }
  dialog.addEventListener('pointerdown', (event) => { pressedOutside = outsideDialog(event); });
  dialog.addEventListener('click', (event) => {
    if (pressedOutside && outsideDialog(event)) dialog.close('set');
    pressedOutside = false;
  });
  slider.addEventListener('input', () => {
    draft.hue = Number(slider.value);
    render();
  });

  eyedropper.disabled = typeof window.EyeDropper !== 'function';
  eyedropper.addEventListener('click', async () => {
    if (sampling) return;
    const request = new AbortController();
    sampling = request;
    try {
      const { sRGBHex } = await new window.EyeDropper().open({ signal: request.signal });
      if (dialog.open && sampling === request) {
        draft = fromHex(sRGBHex);
        render();
      }
    } catch {
      // Dismissing the eyedropper leaves the current draft in place.
    } finally {
      if (sampling === request) sampling = undefined;
    }
  });

  dialog.addEventListener('close', () => {
    sampling?.abort();
    sampling = undefined;
    const confirmed = dialog.returnValue === 'set';
    finish(confirmed ? toHex(draft) : initial, confirmed);
  });

  return {
    open(color, anchor) {
      initial = color;
      draft = fromHex(color);
      dialog.returnValue = '';
      dialog.showModal();
      if (anchor) {
        const trigger = anchor.getBoundingClientRect();
        const gap = 8;
        const right = trigger.right + gap;
        const left = right + dialog.offsetWidth <= window.innerWidth - gap
          ? right : trigger.left - dialog.offsetWidth - gap;
        dialog.style.left = `${Math.max(gap, left)}px`;
        dialog.style.top = `${Math.max(gap, Math.min(trigger.top, window.innerHeight - dialog.offsetHeight - gap))}px`;
      } else {
        dialog.style.removeProperty('left');
        dialog.style.removeProperty('top');
      }
      render();
    },
    cancel() { if (dialog.open) dialog.close('cancel'); },
  };
}
