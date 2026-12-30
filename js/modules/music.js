import { $ } from './dom.js';

const TRACK = 'assets/audio/calm-hills.mp3?v=2', LEVEL = 0.35, KEY = 'music';
// Browsers never allow sound before a visitor interacts, so music begins softly with their first click.
// Set this to false to keep it off until someone presses the music button.
const START_ON_FIRST_CLICK = true;

const recall = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const remember = value => { try { localStorage.setItem(KEY, value); } catch { /* Storage can be blocked. */ } };

/** Calm background music with an on/off button. The visitor's choice is remembered. */
export function initMusic() {
  const button = $('.music-toggle'), label = button && $('.music-label', button);
  if (!button) return;
  let audio = null, fading = 0, on = false;

  const show = () => {
    button.classList.toggle('is-on', on);
    label.textContent = on ? 'Music on' : 'Music off';
  };
  const fade = (level, done) => {
    clearInterval(fading);
    fading = setInterval(() => {
      const gap = level - audio.volume;
      audio.volume = Math.abs(gap) < 0.02 ? level : audio.volume + Math.sign(gap) * 0.02;
      if (audio.volume !== level) return;
      clearInterval(fading);
      done?.();
    }, 50);
  };
  const play = async () => {
    if (!audio) { // Nothing is downloaded until music is wanted.
      audio = new Audio(TRACK);
      audio.loop = true;
      audio.volume = 0;
    }
    on = true;
    show();
    try {
      await audio.play();
      if (on) fade(LEVEL);
    } catch {
      on = false;
      show();
    }
  };
  const stop = () => {
    on = false;
    show();
    fade(0, () => audio.pause());
  };

  const firstClick = event => {
    // Leave the first click alone if it opens another tab or a file.
    if (event.target.closest?.('.music-toggle,a[target="_blank"],a[download]')) return;
    document.removeEventListener('click', firstClick, true);
    if (!on) play();
  };
  button.addEventListener('click', () => {
    document.removeEventListener('click', firstClick, true);
    if (on) stop();
    else play();
    remember(on ? 'on' : 'off');
  });
  if (START_ON_FIRST_CLICK && recall() !== 'off' && !navigator.connection?.saveData) document.addEventListener('click', firstClick, true);

  // Silent while the visitor is in another tab.
  document.addEventListener('visibilitychange', () => {
    if (!on) return;
    if (document.hidden) audio.pause();
    else audio.play().catch(() => { on = false; show(); });
  });
  show();
  button.hidden = false;
}
