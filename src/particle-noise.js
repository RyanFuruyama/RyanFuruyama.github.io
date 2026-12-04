import { ballOptions } from './ball-settings.js?v=12';

const liquidSettings = {
  intensity: 128,
  colorVariation: .8,
  saturation: .6,
  brightness: .5,
  density: .36,
  sizeMin: 1,
  sizeMax: 6,
  sizeDistribution: .12,
  opacity: .35,
  fps: 8,
  blend: 'soft-light',
};

const overlapSettings = {
  ...liquidSettings,
  intensity: 109,
  colorVariation: .38,
  saturation: .28,
  brightness: .32,
  density: .27,
  sizeDistribution: .06,
  opacity: .19,
  fps: 7,
  blend: 'hard-light',
};

export function getParticleSettings() {
  return ballOptions.overlay ? overlapSettings : liquidSettings;
}

function particleColor(settings) {
  const hue = Math.random() * settings.colorVariation * 12;
  const saturation = Math.max(0, Math.min(1, settings.saturation + (Math.random() - .5) * .2));
  const lightness = Math.max(0, Math.min(1, settings.brightness + (Math.random() - .5) * .4));
  const amplitude = saturation * Math.min(lightness, 1 - lightness);
  const noise = (Math.random() - .5) * settings.intensity;
  return [0, 8, 4].map((offset) => {
    const k = (offset + hue) % 12;
    return (lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255 + noise;
  });
}

function createParticleRecipe(settings, side) {
  const colors = Array.from({ length: 1024 }, () => particleColor(settings));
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
    colors,
    shapes,
    count: Math.floor(side * side * settings.density),
    sizeCurve: 1 + (1 - 2 * settings.sizeDistribution) * 4,
    alpha: Math.round(settings.opacity * 255),
  };
}

export function createParticleNoise(context) {
  const tile = document.createElement('canvas');
  const side = tile.width = tile.height = 160;
  const surface = tile.getContext('2d');
  const image = surface.createImageData(side, side);
  const pixels = image.data;
  const recipes = new WeakMap();
  let previousSettings;
  let previousFrame = -1;
  let pattern;

  return (frame) => {
    const settings = getParticleSettings();
    if (frame === previousFrame && settings === previousSettings) return pattern;
    previousSettings = settings;
    previousFrame = frame;

    let recipe = recipes.get(settings);
    if (!recipe) {
      recipe = createParticleRecipe(settings, side);
      recipes.set(settings, recipe);
    }
    const { colors, shapes, count, sizeCurve, alpha } = recipe;
    pixels.fill(0);
    for (let i = 0; i < count; i++) {
      const startX = Math.floor(Math.random() * side);
      const startY = Math.floor(Math.random() * side);
      const shape = shapes[Math.floor(Math.random() ** sizeCurve * shapes.length)];
      const [red, green, blue] = colors[Math.floor(Math.random() * colors.length)];
      for (let y = 0; y < shape.length; y++) {
        const row = ((startY + y) % side) * side;
        const [left, right] = shape[y];
        for (let x = left; x <= right; x++) {
          // Wrap particles crossing a tile edge so the repeat stays seamless.
          const offset = (row + (startX + x) % side) * 4;
          pixels[offset] = red;
          pixels[offset + 1] = green;
          pixels[offset + 2] = blue;
          pixels[offset + 3] = alpha;
        }
      }
    }
    surface.putImageData(image, 0, 0);
    pattern = context.createPattern(tile, 'repeat');
    return pattern;
  };
}
