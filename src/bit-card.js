import { assetFrameSize } from './media-assets.js?v=5';
import { scheduleFrame } from './schedule.js?v=1';

const palette = ['blue', 'red', 'green', 'gold', 'yellow'];
const descriptions = {
  vessel: `This lightweight sample instrument was built for special sounds captured during studio and field-recording sessions for sample packs.

The interface is built to be highly customizable, but remain familiar. It’s composed of 3 UI colors, 2 text colors, a background image and a foreground image.

The design language is similarly restrained, to increase the feeling of minimalism and ease of use. It’s built from rectangles, straight lines, and circles.`,
  'coso-prototype': 'Animations, UI components, and performance features from when I ported the Splice Coso app to web and we renamed it Create. Users create song ideas by cycling through the Splice catalog as it dynamically re-sorts based on musical compatibility.',
  molecules: 'I spent a few months obsessed with noise and building my own tools so I could have more control. I started making some graphic posters to have something to use and refine my tools on. This one features my film grain texture, which I’m using as a mask to get a pulpy screen print type of look, and my favorite, a riverbed rock type of noise, which makes lovely oblong ovals of different intensities, used here at a very small size.',
  'packs-stacks': 'We had a series of cross-functional design sprints around the neglected mobile traffic coming to Splice to use our music tool Create. I redesigned much of the layout and UI elements for that context, and also made explorations expanding the modes and use cases.\n\nThis particular version centered around a content browsing > music making flow, remixing samples you found and liked.',
  'green-gradient': 'Another poster from my period of obsession with hand built noise tools. This one features my attempts to mimic risograph printing, as well as a directional, gradient particle noise tool I built partially to work around figma not having good dithering tools like photoshop.',
  'coso-saved': "The layout we landed on for Splice Create's landing page. Visitors were encouraged to browse the Splice catalog while crafting unique musical ideas by stacking compatible loops.",
  canvas: 'For a brief, glorious moment, I sought to unite all corners of Splice by combining learning how to make songs in your favorite genre, a simple, web based set of creation tools for making modular idea nuggets, and a tie in to our marketplace for sounds. I pitched the hell out of it but sadly never broke through. Still think that pitch was my greatest deck of all time, I keep it on my personal computer. Instead, the skills product died and everyone involved quit. So it goes!',
  coffee: 'A poster I made playing around with an early version of the Paper design tool.',
  'vessel-controls': 'The knob Jonas and I designed for Arcade at Output has been copied and used on countless software synths. I grew to hate it. Digital knobs save space, but they’re awkward to use. At Splice I was determined to ship something more intuitive but no less compact.',
  'bipolar-diagrams': `These are some of my explorations for the multi-polar macro, a master control for an effect that affords opposing values or serves more than one purpose.

We built and tested a few ideas before settling on a simple combination of two semi circles.`,
  'bipolar-macros': `The designs here represent some of my explorations to find a design for the bi-polar macro, a master effect that would represent either a split purpose or an audio effect that affords negative and positive values.

We built and tested a few ideas before settling on a simple combination of two semi circles.`,
  'mod-slider': 'For Vessel’s largest control element, I was inspired by a slider I saw in StarWars. From that inspiration, I created a slider that merged the 3 elements of Vessel’s design language: line, rectangle, and circle.',
};

export function createBitCard(frame, asset, index, onFlip) {
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'bit-card';
  if (asset.cornerRadius) button.style.setProperty('--bit-radius', `${asset.cornerRadius}px`);
  const chooseColor = () => {
    const choices = palette.filter((color) => color !== button.dataset.color);
    const color = choices[Math.floor(Math.random() * choices.length)];
    button.dataset.color = color;
    button.style.setProperty('--bit-color', `var(--letter-${color})`);
  };
  if (asset.displayScale) button.style.width = `${asset.displayScale * 100}%`;
  button.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-label', `${asset.title}: show details`);
  const rotor = document.createElement('span'); rotor.className = 'bit-rotor';
  frame.classList.add('bit-front'); frame.setAttribute('aria-hidden', 'true');
  const back = document.createElement('span'); back.className = 'bit-back'; back.setAttribute('aria-hidden', 'true');
  const title = document.createElement('span'); title.className = 'bit-title'; title.textContent = asset.title;
  const description = document.createElement('span'); description.className = 'bit-description body-small'; description.textContent = descriptions[asset.id] || 'A small piece of a bigger idea. A moment from the process, with a little room left for discovery.';
  const hint = document.createElement('span'); hint.className = 'bit-hint'; hint.textContent = 'flip back ↗';
  back.append(title, description, hint); rotor.append(frame, back); button.append(rotor);
  let flipped = false, touch, turn;
  let measuredWidth = 0;
  function resizeCard() {
    const width = button.clientWidth;
    if (!width) return;
    measuredWidth = width;
    const frameSize = assetFrameSize(asset);
    button.classList.toggle('bit-card-wide', frameSize.width / frameSize.height > 2.3);
    // The artwork stays at its original scale while the mobile details widen.
    if (asset.displayScale) {
      const columnWidth = button.parentElement.clientWidth;
      frame.style.width = `${columnWidth * asset.displayScale}px`;
      button.style.setProperty('--bit-column-width', `${columnWidth}px`);
    }
    const frontHeight = frame.offsetHeight;
    const style = getComputedStyle(back);
    const children = [...back.children].filter((child) => getComputedStyle(child).display !== 'none');
    const contentHeight = children.reduce((height, child) => {
      const css = getComputedStyle(child);
      return height + child.offsetHeight + (parseFloat(css.marginTop) || 0) + (parseFloat(css.marginBottom) || 0);
    }, 0) + (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0) + (parseFloat(style.rowGap) || 0) * Math.max(0, children.length - 1);
    rotor.style.height = `${Math.ceil(flipped ? Math.max(frontHeight, contentHeight + 2) : frontHeight)}px`;
  }
  const scheduleResize = scheduleFrame(resizeCard);
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(() => {
      // Ignore our own height animation; remeasure wrapping only on width changes.
      if (button.clientWidth !== measuredWidth) scheduleResize();
    });
    observer.observe(button);
    const textObserver = new ResizeObserver(scheduleResize);
    textObserver.observe(description); textObserver.observe(title);
  }
  document.fonts?.ready.then(scheduleResize);
  document.addEventListener('portfolio-typography-change', scheduleResize);
  scheduleResize();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const resetTilt = () => { button.style.setProperty('--tilt-x', '0deg'); button.style.setProperty('--tilt-y', '0deg'); };
  button.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || reduced.matches) return;
    const bounds = button.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
    button.style.setProperty('--tilt-x', `${-y * 3}deg`); button.style.setProperty('--tilt-y', `${x * 3}deg`);
  });
  button.addEventListener('pointerleave', resetTilt);
  button.addEventListener('blur', resetTilt);
  button.addEventListener('pointerdown', (event) => { touch = { x: event.clientX, y: event.clientY }; });
  button.addEventListener('pointercancel', () => { touch = undefined; resetTilt(); });
  button.addEventListener('click', (event) => {
    if (!flipped) chooseColor();
    const bounds = button.getBoundingClientRect();
    let x = 1, y = 0;
    if (event.detail && bounds.width && bounds.height) {
      x = ((touch?.x ?? event.clientX) - bounds.left) / bounds.width * 2 - 1;
      y = ((touch?.y ?? event.clientY) - bounds.top) / bounds.height * 2 - 1;
      // A comfortable central safe area always turns right over left.
      if (Math.abs(x) < .35 && Math.abs(y) < .35) { x = 1; y = 0; }
    }
    const length = Math.hypot(x, y) || 1;
    button.style.setProperty('--flip-x', String(-y / length));
    button.style.setProperty('--flip-y', String(x / length));
    flipped = !flipped; touch = undefined; resetTilt();
    button.classList.toggle('is-flipped', flipped);
    if (!reduced.matches) {
      // The back's half-turn cancels either sign of 180°. Start the return
      // at -180° so the clicked edge moves away on either face.
      turn?.cancel();
      const rotate = (angle) => `rotate3d(var(--flip-x), var(--flip-y), 0, ${angle}deg)`;
      turn = rotor.animate([
        { transform: rotate(flipped ? 0 : -180) },
        { transform: rotate(flipped ? 180 : 0) },
      ], { duration: 650, easing: 'cubic-bezier(.22,.7,.22,1)' });
    }
    button.setAttribute('aria-pressed', String(flipped));
    button.setAttribute('aria-label', `${asset.title}: ${flipped ? 'show artwork' : 'show details'}`);
    back.setAttribute('aria-hidden', String(!flipped));
    resizeCard();
    onFlip?.();
  });
  return button;
}
