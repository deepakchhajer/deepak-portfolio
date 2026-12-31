import { el } from './dom.js';
import { hourNow } from './sky.js';

const STAY = 6500; // Milliseconds the greeting stays open after the last tap.
// [from this hour, greeting, a kind word, a word for the time of day]. Before the first one the last one is still true.
const WORDS = [
  [5, 'Good morning', 'Hope your day starts gently.', 'A fresh page for new ideas.'],
  [12, 'Good afternoon', 'Hope your day is going well.', 'A good hour for good work.'],
  [17, 'Good evening', 'Hope you had a good day.', 'A nice time to slow down.'],
  [21, 'Good night', 'Thank you for stopping by.', 'Take it slow and rest well.'],
];
export const wordsFor = hour => WORDS.findLast(([from]) => hour >= from) ?? WORDS.at(-1);

/** What each tap says: the greeting first, then the visitor's own time, then where to go next. */
const LINES = [
  ([, hello, wish]) => [`Hii! ${hello}`, wish],
  ([, , , note]) => [`It’s ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} for you`, note],
  () => ['Want to talk?', '“Book a call” is right below.'],
];

/**
 * A tap on the portrait makes it glow softly and say hi, with a greeting that suits the visitor's own clock.
 * More taps, on the portrait or on the bubble, bring the next line. It works on the still picture too.
 * `onHello` lets the moving head join in.
 */
export function initGreeting(holder, onHello) {
  const button = el('button', { className: 'hello', type: 'button', ariaLabel: 'Say hi to Deepak' });
  const bubble = el('p', { className: 'greeting' });
  bubble.setAttribute('role', 'status'); // Read out by screen readers.
  let light = null, timer = 0, step = -1;

  const close = () => {
    holder.classList.remove('is-greeting');
    light?.remove();
    light = null;
    step = -1;
  };
  const speak = () => {
    step = (step + 1) % LINES.length;
    const [title, words] = LINES[step](wordsFor(hourNow()));
    bubble.replaceChildren(el('strong', {}, title), el('span', {}, words));
    bubble.dataset.step = step;
    if (!light) {
      light = el('span', { className: 'shine', ariaHidden: 'true' }, el('i', { className: 'halo' }), ...Array.from({ length: 5 }, () => el('b')));
      holder.prepend(light);
    }
    holder.classList.add('is-greeting');
    clearTimeout(timer);
    timer = setTimeout(close, STAY);
    onHello?.();
  };
  button.addEventListener('click', speak);
  bubble.addEventListener('click', speak);
  holder.append(button, bubble);
}
