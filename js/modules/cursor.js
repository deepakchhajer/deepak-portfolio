import { el, motionAllowed } from './dom.js';

/**
 * Small like, play, bell and comment reactions that float up when a main button is clicked, as in a live stream.
 * The pointer itself is an ordinary CSS cursor (nature.css), so it never lags and needs no script.
 */
export function initCursor() {
  if (!motionAllowed() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let turn = 0;
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button || !event.target.closest?.('.button,.nav-cta')) return;
    for (let i = 0; i < 3; i++) {
      const bit = el('i', { className: 'reaction', ariaHidden: 'true' }), side = (i - 1) * 24 + Math.random() * 14 - 7, rise = 70 + Math.random() * 45;
      bit.style.left = `${event.clientX}px`;
      bit.style.top = `${event.clientY}px`;
      bit.style.backgroundPosition = `${(turn++ % 4) * (100 / 3)}% 0`;
      document.body.append(bit);
      bit.animate([
        { transform: 'translate(0, 0) scale(.2)', opacity: 0 },
        { transform: `translate(${side * 0.6}px, ${-rise * 0.4}px) rotate(${side * 0.5}deg) scale(1)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${side * 1.3}px, ${-rise}px) rotate(${-side * 0.5}deg) scale(.7)`, opacity: 0 },
      ], { duration: 950 + i * 110, delay: i * 45, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' }).finished.catch(() => {}).then(() => bit.remove());
    }
  }, { passive: true });
}
