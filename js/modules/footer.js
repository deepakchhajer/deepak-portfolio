import { $, $$, motionAllowed } from './dom.js';

/** Footer: the time in India, and the large name that rises into view. */
export function initFooter() {
  const clock = $('.footer-clock time'), name = $('.footer-name');
  if (clock) {
    const format = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
    const show = () => { clock.textContent = format.format(new Date()); };
    show();
    setInterval(show, 15000);
    clock.parentElement.hidden = false;
  }
  if (!name || !motionAllowed()) return;
  $$('b', name).forEach((letter, i) => letter.style.setProperty('--i', i));
  name.classList.add('is-waiting');
  new IntersectionObserver(([entry]) => name.classList.toggle('is-waiting', !entry.isIntersecting), { threshold: 0.15 }).observe(name);
}
