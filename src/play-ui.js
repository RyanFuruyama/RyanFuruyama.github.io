export const icon = (paths) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

export function playHeader(title, subtitle) {
  return `<header class="play-header">
    <h2 class="play-title" tabindex="-1">${title}</h2>
    <span class="play-subtitle">${subtitle}</span>
  </header>`;
}

export function addSettingsLink(panel) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'play-settings-link';
  // Lucide settings and circle-plus (Hairtracker) · public/lucide-license.txt
  const gear = icon(`<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />
  <circle cx="12" cy="12" r="3" />`);
  button.innerHTML = `${gear}<span class="play-arrow-clip">
    ${icon('<path d="M12 20V4m-7 7 7-7 7 7" />')}
    ${icon('<path d="M12 4v16m-7-7 7 7 7-7" />')}
  </span>`;
  panel.querySelector('.play-actions').after(button);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function update(scrolled) {
    button.classList.toggle('is-scrolled', scrolled);
    button.setAttribute('aria-label', scrolled ? 'back to top' : 'settings');
  }
  function sync() {
    if (!panel.isConnected || panel.closest('[hidden]')) return;
    const scrolled = button.classList.contains('is-scrolled');
    if (!scrolled && window.scrollY > 24) update(true);
    else if (scrolled && window.scrollY <= 4) update(false);
  }
  update(false);
  window.addEventListener('scroll', sync, { passive: true });
  document.addEventListener('portfolio-view-change', sync);
  button.addEventListener('click', () => {
    const behavior = reduced.matches ? 'instant' : 'smooth';
    if (button.classList.contains('is-scrolled')) window.scrollTo({ top: 0, behavior });
    // Align the last control, leaving the stage padding below the viewport
    // for Safari to composite behind its toolbar.
    else panel.scrollIntoView({ block: 'end', behavior });
  });
}

export function playAbout() {
  return `<summary><span class="play-eye-closed">${icon('<path d="M3 10c2.4 3.2 5.4 4.8 9 4.8s6.6-1.6 9-4.8M6 13l-2 3m8-1v3m6-5 2 3" />')}</span><span class="play-eye-open">${icon('<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" />')}</span>about</summary>`;
}

export function playChoice(label, key, values, labels, selected = 0) {
  return `<div class="play-choice" role="group" aria-label="${label}" style="--choices:${values.length};--choice-index:${selected}">
    <span class="play-choice-pill" aria-hidden="true"></span>
    ${values.map((value, i) => `<button type="button" data-${key}="${value}" aria-pressed="${i === selected}">${labels[i]}</button>`).join('')}
  </div>`;
}

export function nextPlayColor(previous) {
  const colors = ['blue', 'red', 'green', 'gold', 'yellow'].filter(color => color !== previous);
  return colors[Math.floor(Math.random() * colors.length)];
}

export function selectChoice(group, index) {
  group.dataset.color = nextPlayColor(group.dataset.color);
  group.style.setProperty('--choice-color', `var(--letter-${group.dataset.color})`);
  group.style.setProperty('--choice-index', index);
  group.querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
}

export function crayonFilter(id) {
  return `<filter id="${id}">
    <feTurbulence type="fractalNoise" baseFrequency=".78" numOctaves="2" seed="8" result="grain" />
    <feDisplacementMap in="SourceGraphic" in2="grain" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
  </filter>`;
}
