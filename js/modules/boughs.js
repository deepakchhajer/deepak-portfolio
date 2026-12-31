import { $$, el, random } from './dom.js';

/** Branches at the page edges sway and let go of a few leaves, only while they are on screen, which keeps slower computers smooth. */
export function initBoughs() {
  const observer = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      target.classList.toggle('is-near', isIntersecting);
      target.nextElementSibling.classList.toggle('is-near', isIntersecting);
    }
  }, { rootMargin: '0px 0px 300px' });
  const count = innerWidth < 700 ? 4 : 7;
  for (const bough of $$('.bough')) {
    const left = bough.classList.contains('bough-left');
    // Each leaf has its own place, pace and path. Its shape and colour for each time of day are in palette.css.
    const leaves = Array.from({ length: count }, (_, i) => {
      const leaf = el('i', { className: `leaf-${i % 4}` }), time = random(13, 21);
      const path = {
        x: `${random(24, 84)}%`, y: `${random(34, 62)}%`, size: `${random(13, 24)}px`, time: `${time}s`, wait: `${-random(0, time)}s`,
        drift: `${left ? random(-30, 90) : random(-190, -40)}px`, down: `${random(300, 620)}px`, spin: `${random(-320, 320)}deg`,
      };
      for (const [name, value] of Object.entries(path)) leaf.style.setProperty(`--${name}`, value);
      return leaf;
    });
    bough.after(el('span', { className: `fall ${left ? 'fall-left' : 'fall-right'}`, ariaHidden: 'true' }, ...leaves));
    observer.observe(bough);
  }
}
