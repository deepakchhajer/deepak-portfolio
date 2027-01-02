import { $ } from './dom.js';
import { sky, onSkyChange } from './sky.js';

/** Footer button that starts or stops the rain on the page. Its sound has a button of its own. boot.js does the change. */
export function initRainSwitch() {
  const button = $('[data-rain]');
  if (!button) return;
  const mark = () => button.setAttribute('aria-pressed', String(sky().weather === 'rain'));
  button.addEventListener('click', () => {
    const detail = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(detail)); // The button answers first, and the sky follows in the next frame.
    requestAnimationFrame(() => setTimeout(() => document.dispatchEvent(new CustomEvent('rainchoice', { detail }))));
  });
  onSkyChange(mark);
  mark();
}
