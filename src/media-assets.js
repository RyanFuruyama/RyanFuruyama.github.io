// Responsive source selection is shared by headers, index cards, and galleries.
export const mediaQueries = Object.freeze({
  nativeScroll: '(max-width: 800px), (pointer: coarse)',
  compactVideo: '(max-width: 600px), (pointer: coarse)',
});
export function imageDescriptor(asset, { expanded = false, largest = false } = {}) {
  const source = expanded && asset.header ? asset.header : asset;
  const variants = source.variants || (source.widths || [640, 1200, 1800]).map((width) => ({ src: `/public/work/${source.image}-${width}.webp`, width }));
  const preferred = largest ? variants.at(-1) : variants.find(({ width }) => width >= 1200) || variants.at(-1);
  return {
    ...source, src: preferred.src,
    srcset: variants.map(({ src, width }) => `${src} ${width}w`).join(', '),
    sizes: source.sizes || (expanded ? '(max-width: 1400px) calc(100vw - 48px), 1200px' : '(max-width: 800px) 90vw, 600px'),
  };
}
export function videoDescriptor(asset, { expanded = false, small = true } = {}) {
  const direct = /\.mp4(?:[?#]|$)/.test(asset.video);
  const widths = asset.videoWidths || [960, 1600];
  const width = widths[small ? 0 : 1] || widths.at(-1);
  return {
    ...asset,
    src: direct ? small && asset.videoMobile ? asset.videoMobile : asset.video : `/public/work/${asset.video}-${width}.mp4`,
    poster: asset.poster || (asset.variants ? asset.variants.at(-1).src : `/public/work/${asset.image}-1200.webp`),
    preload: expanded ? 'metadata' : 'none',
  };
}

// Cropped presentation dimensions drive both card height and mosaic allocation.
export function assetFrameSize(asset) {
  return { width: asset.width - (asset.cropLeft || 0) - (asset.cropRight || 0), height: asset.height - (asset.cropTop || 0) - (asset.cropBottom || 0) };
}
