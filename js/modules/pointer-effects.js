import { $$, motionAllowed } from './dom.js';

/** Buttons lean towards a mouse pointer; logo cards tilt in 3D. */
export function initPointerEffects() {
  if (!motionAllowed() || !matchMedia('(pointer: fine)').matches) return;
  for (const button of $$('.button')) {
    button.addEventListener('pointermove', event => {
      const box = button.getBoundingClientRect();
      button.style.setProperty('--mx', `${((event.clientX - box.left) / box.width - 0.5) * 10}px`);
      button.style.setProperty('--my', `${((event.clientY - box.top) / box.height - 0.5) * 8}px`);
    });
    button.addEventListener('pointerleave', () => {
      button.style.removeProperty('--mx');
      button.style.removeProperty('--my');
    });
  }
  for (const card of $$('[data-tilt]')) {
    card.addEventListener('pointermove', event => {
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5, y = (event.clientY - box.top) / box.height - 0.5;
      card.style.transform = `perspective(700px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  }
}
