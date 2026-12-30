import { $, $$, el, motionAllowed } from './dom.js';

const recall = key => { try { return localStorage.getItem(key); } catch { return null; } };
const remember = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };

/** Save the choice and load the page again, so every feature starts in the chosen way. */
function setMotion(on) {
  if (remember('motion', on ? 'on' : 'off')) location.reload();
}

/** Some devices ask websites for no animation. Say so, and let the visitor turn it on. */
function offerMotion() {
  if (motionAllowed() || recall('motion') || recall('motion-asked')) return;
  const turnOn = el('button', { type: 'button', className: 'motion-on' }, 'Turn on animations');
  const close = el('button', { type: 'button', className: 'motion-close', ariaLabel: 'Keep animations off' }, '×');
  const note = el('div', { className: 'motion-offer' }, el('span', {}, 'Animations are off on this device.'), turnOn, close);
  note.setAttribute('role', 'region');
  note.setAttribute('aria-label', 'Animations');
  turnOn.addEventListener('click', () => setMotion(true));
  close.addEventListener('click', () => { remember('motion-asked', 'yes'); note.remove(); });
  document.body.append(note);
}

/** Footer: animation switch, the time in India, and the large name that rises into view. */
export function initFooter() {
  const button = $('.motion-toggle'), clock = $('.footer-clock time'), name = $('.footer-name');
  if (button) {
    button.textContent = `Animations: ${motionAllowed() ? 'on' : 'off'}`;
    button.addEventListener('click', () => setMotion(!motionAllowed()));
    button.hidden = false;
  }
  offerMotion();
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
