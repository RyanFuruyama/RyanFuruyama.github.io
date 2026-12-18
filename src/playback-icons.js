const playOutline = 'M4.75 6.00481V18.9952C4.75 20.5348 6.41667 21.497 7.75 20.7272L19 14.2321C20.3333 13.4623 20.3333 11.5377 19 10.7679L7.75 4.27276C6.41667 3.50296 4.75 4.46521 4.75 6.00481Z';

export function playbackIcon(action, id) {
  const icons = {
    still: `<clipPath id="${id}-pause">
        <rect x="5" y="4" width="6" height="16" rx="1" />
        <rect x="13" y="4" width="6" height="16" rx="1" />
      </clipPath>
      <g stroke-width="3" clip-path="url(#${id}-pause)">
        <rect x="5" y="4" width="6" height="16" rx="1" />
        <rect x="13" y="4" width="6" height="16" rx="1" />
      </g>`,
    play: `<clipPath id="${id}-play"><path d="${playOutline}" /></clipPath>
      <path d="${playOutline}" stroke-width="3" clip-path="url(#${id}-play)" />`,
  };
  return icons[action];
}
