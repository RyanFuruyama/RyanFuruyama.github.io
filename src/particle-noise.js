import { renderOptions as ballOptions } from './ball-settings.js?v=28';

const liquidSettings = {
  intensity: 128,
  brightness: .5,
  sizeMin: 1,
  sizeMax: 6,
  sizeDistribution: .12,
  blend: 'soft-light',
};

const overlapSettings = {
  ...liquidSettings,
  intensity: 109,
  brightness: .32,
  sizeDistribution: .06,
  blend: 'hard-light',
};

const recipes = new WeakMap();

export function getParticleSettings() {
  return ballOptions.overlay ? overlapSettings : liquidSettings;
}

function particleShade(settings) {
  const lightness = Math.max(0, Math.min(1, settings.brightness + (Math.random() - .5) * .4));
  const noise = (Math.random() - .5) * settings.intensity;
  return lightness * 255 + noise;
}

function createParticleRecipe(settings) {
  const shades = Uint8ClampedArray.from({ length: 1024 }, () => particleShade(settings));
  const { sizeMin, sizeMax } = settings;
  const shapes = Array.from({ length: sizeMax - sizeMin + 1 }, (_, index) => {
    const size = index + sizeMin;
    const radius = size / 2;
    const rows = [];
    for (let y = 0; y < size; y++) {
      const halfWidth = Math.sqrt(radius ** 2 - (y + .5 - radius) ** 2);
      const left = Math.ceil(radius - halfWidth - .5);
      const right = Math.floor(radius + halfWidth - .5);
      rows.push([left, right]);
    }
    return rows;
  });
  return {
    shades,
    shapes,
    sizeCurve: 1 + (1 - 2 * settings.sizeDistribution) * 4,
  };
}

export function createParticleNoise(context) {
  const tile = document.createElement('canvas');
  const side = tile.width = tile.height = 160;
  const surface = tile.getContext('2d');
  const image = surface.createImageData(side, side);
  const pixels = image.data;
  let previousSettings;
  let previousFrame = -1;
  let previousDensity, previousMask;
  let pattern;

  return (frame, mask, density) => {
    const settings = getParticleSettings();
    if (frame === previousFrame && settings === previousSettings && density === previousDensity && mask === previousMask) return pattern;
    previousSettings = settings;
    previousFrame = frame;
    previousDensity = density;
    previousMask = mask;

    let recipe = recipes.get(settings);
    if (!recipe) {
      recipe = createParticleRecipe(settings);
      recipes.set(settings, recipe);
    }
    const { shades, shapes, sizeCurve } = recipe;
    const count = Math.floor(side * side * density);
    pixels.fill(0);
    for (let i = 0; i < count; i++) {
      const startX = Math.floor(Math.random() * side);
      const startY = Math.floor(Math.random() * side);
      const shape = shapes[Math.floor(Math.random() ** sizeCurve * shapes.length)];
      const shade = shades[Math.floor(Math.random() * shades.length)];
      const alpha = mask ? 255 * Math.random() : 255;
      for (let y = 0; y < shape.length; y++) {
        const row = ((startY + y) % side) * side;
        const [left, right] = shape[y];
        for (let x = left; x <= right; x++) {
          // Wrap particles crossing a tile edge so the repeat stays seamless.
          const offset = (row + (startX + x) % side) * 4;
          pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = shade;
          pixels[offset + 3] = alpha;
        }
      }
    }
    surface.putImageData(image, 0, 0);
    pattern = context.createPattern(tile, 'repeat');
    return pattern;
  };
}
