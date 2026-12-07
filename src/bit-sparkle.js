export function playBitTwinkles(layer, reducedMotion, onEnd, { color = '#fff', durationScale = 1 } = {}) {
  if (!layer.isConnected || reducedMotion.matches) return;
  const width = layer.clientWidth;
  const height = layer.clientHeight;
  if (!width || !height) return;
  const scale = Math.min(window.devicePixelRatio || 1, 1.5);
  layer.width = Math.ceil(width * scale);
  layer.height = Math.ceil(height * scale);
  const paint = layer.getContext('2d');
  if (!paint) return;
  paint.setTransform(layer.width / width, 0, 0, layer.height / height, 0, 0);
  paint.fillStyle = color;

  const marks = Array.from({ length: 48 }, (_, index) => {
    let x = .1 + Math.random() * .8;
    let y = .1 + Math.random() * .8;
    if (Math.random() < .7) {
      const inset = .08 + Math.random() * .15;
      const edge = Math.random() < .5 ? inset : 1 - inset;
      if (Math.random() < .5) x = edge;
      else y = edge;
    }
    return {
      x: x * width, y: y * height,
      delay: index === 0 ? 0 : 35 + Math.random() * 320,
      duration: 280 + Math.random() * 220,
    };
  });
  const end = Math.max(...marks.map(({ delay, duration }) => delay + duration));
  let start, frame;
  function draw(now) {
    start ??= now;
    const elapsed = (now - start) / durationScale;
    if (elapsed >= end || !layer.isConnected || reducedMotion.matches) {
      onEnd();
      return;
    }
    paint.clearRect(0, 0, width, height);
    for (const { x, y, delay, duration } of marks) {
      const progress = (elapsed - delay) / duration;
      if (progress <= 0 || progress >= 1) continue;
      paint.globalAlpha = progress < .16 ? 1 - (1 - progress / .16) ** 2 : ((1 - progress) / .84) ** 2;
      paint.beginPath();
      paint.rect(x - 4.5, y - .65, 9, 1.3);
      paint.rect(x - .65, y - 4.5, 1.3, 9);
      paint.fill();
    }
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}

export function attachBitSparkle(figure, card, asset, reducedMotion) {
  const layer = document.createElement('canvas');
  layer.className = 'bit-sparkle-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.width = layer.height = 1;
  if (asset.displayScale) layer.style.setProperty('--sparkle-width', `${asset.displayScale * 100}%`);
  if (asset.cornerRadius) layer.style.borderRadius = `${asset.cornerRadius}px`;
  figure.append(layer);

  let timer, cancelTwinkles;
  function stop() {
    clearTimeout(timer);
    cancelTwinkles?.();
    layer.classList.remove('is-twinkling');
  }

  function play() {
    layer.classList.add('is-twinkling');
    cancelTwinkles = playBitTwinkles(layer, reducedMotion, stop);
    if (!cancelTwinkles) stop();
  }

  card.addEventListener('click', () => {
    stop();
    // The regular flip lasts 650 ms. Begin the twinkle 400 ms before it settles.
    if (!reducedMotion.matches) timer = setTimeout(play, 250);
  });
}
