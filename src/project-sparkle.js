import { playBitTwinkles } from './bit-sparkle.js?v=3';

export function playProjectSparkle(surface, reducedMotion, projectId) {
  surface.querySelector('.work-sparkle')?.remove();
  if (reducedMotion.matches) return;
  const layer = document.createElement('canvas');
  layer.className = 'work-sparkle';
  const lightArtwork = projectId === 'supio' || projectId === 'output';
  if (lightArtwork) {
    layer.style.mixBlendMode = 'normal';
    layer.style.opacity = '.6';
  }
  layer.setAttribute('aria-hidden', 'true');
  surface.append(layer);
  const remove = () => layer.remove();
  const color = lightArtwork ? '#6ca0bb' : '#fff';
  if (!playBitTwinkles(layer, reducedMotion, remove, { color, durationScale: 2 })) remove();
}
