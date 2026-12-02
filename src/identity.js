const colors = ['var(--letter-gold)', 'var(--letter-green)', 'var(--letter-blue)', 'var(--letter-red)', 'var(--letter-yellow)'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const lettersToAnimate = [];

function animateLetter(span) {
  let timer;
  let active = false;
  function colorize(instant) {
    clearTimeout(timer);
    active = true;
    const choices = colors.filter((color) => color !== span.dataset.color);
    const color = choices[Math.floor(Math.random() * choices.length)];
    span.dataset.color = color;
    span.style.transition = instant || reducedMotion.matches ? 'none' : 'color 500ms ease';
    span.style.color = color;
    timer = setTimeout(() => {
      span.style.transition = reducedMotion.matches ? 'none' : 'color 500ms ease';
      span.style.color = '';
      timer = setTimeout(() => { active = false; }, 500);
    }, 6000 + (instant || reducedMotion.matches ? 0 : 500));
  }
  span.addEventListener('click', () => {
    colorize(true);
  });
  lettersToAnimate.push({ colorize, isActive: () => active });
}

for (const line of document.querySelectorAll('.identity .home-link, .identity p')) {
  const text = line.textContent;
  line.setAttribute('aria-label', text);
  const letters = Array.from(text, (character) => {
    const span = document.createElement('span');
    span.textContent = character;
    span.setAttribute('aria-hidden', 'true');
    span.className = 'identity-letter';
    if (character.trim()) animateLetter(span);
    return span;
  });
  line.replaceChildren(...letters);
}

// Stagger individual letters from one clock, rather than waiting for every
// letter's long independent startup delay.
function automaticColor() {
  if (!reducedMotion.matches && !document.hidden) {
    const available = lettersToAnimate.filter((letter) => !letter.isActive());
    if (available.length) available[Math.floor(Math.random() * available.length)].colorize(false);
  }
  setTimeout(automaticColor, 1800 + Math.random() * 1600);
}
setTimeout(automaticColor, 800);
