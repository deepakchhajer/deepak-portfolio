import { $ } from './dom.js';
import { sky, onSkyChange } from './sky.js';
import { createAmbience } from './ambience.js';
import { recording } from './recordings.js';

const FOLDER = 'assets/audio/', LEVEL = 0.35, KEY = 'music';
// One tune for each time of day in fair weather, and one for when it is cloudy or raining.
const TUNES = {
  morning: ['morning-fair.mp3', 'morning-soft.mp3'],
  day: ['calm-hills.mp3?v=3', 'day-soft.mp3'],
  evening: ['evening-fair.mp3', 'evening-soft.mp3'],
  night: ['night-fair.mp3', 'night-soft.mp3'],
};
// Browsers never allow sound before a visitor interacts, so music begins softly with their first click.
// Set this to false to keep it off until someone presses the music button.
const START_ON_FIRST_CLICK = true;

const recall = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const remember = value => { try { localStorage.setItem(KEY, value); } catch { /* Storage can be blocked. */ } };

const tuneNow = () => {
  const { time, weather } = sky();
  return FOLDER + TUNES[time][weather === 'cloudy' || weather === 'rain' ? 1 : 0];
};
const soundsNow = () => {
  const { time, weather } = sky();
  return [time === 'night' && 'fire', weather === 'windy' && 'wind'].filter(Boolean);
};

/** Calm music and sounds that suit the sky, with an on/off button. The visitor's choice is remembered. */
export function initMusic() {
  const button = $('.music-toggle'), label = button && $('.music-label', button);
  if (!button) return;
  const fading = new WeakMap();
  let audio = null, tune = '', ambience, on = false;

  const show = () => {
    button.classList.toggle('is-on', on);
    label.textContent = on ? 'Music on' : 'Music off';
  };
  const fade = (player, level, done) => {
    clearInterval(fading.get(player));
    fading.set(player, setInterval(() => {
      const gap = level - player.volume;
      player.volume = Math.abs(gap) < 0.02 ? level : player.volume + Math.sign(gap) * 0.02;
      if (player.volume !== level) return;
      clearInterval(fading.get(player));
      done?.();
    }, 50));
  };
  const rainNow = () => recording('rain').want('music', on && sky().weather === 'rain'); // Rainy weather brings the real rain with the music.
  const play = async () => {
    if (tune !== tuneNow()) { // Nothing is downloaded until music is wanted. The tune before this one fades out.
      const before = audio;
      if (before) fade(before, 0, () => before.pause());
      tune = tuneNow();
      audio = new Audio(tune);
      audio.loop = true;
      audio.volume = 0;
    }
    const player = audio;
    on = true;
    show();
    rainNow();
    if (ambience || soundsNow().length) setTimeout(() => { // Making these sounds takes a moment: the click is answered first.
      if (!on) return;
      try {
        ambience ??= createAmbience();
        ambience?.resume().catch(() => {});
        ambience?.set(soundsNow());
      } catch { ambience = null; } // Only the extra sounds are missing.
    }, 120);
    try {
      await player.play();
      if (on && player === audio) fade(player, LEVEL);
    } catch {
      if (player !== audio) return; // Another tune has taken over.
      on = false;
      ambience?.set([]);
      rainNow();
      show();
    }
  };
  const stop = () => {
    const player = audio;
    on = false;
    show();
    rainNow();
    ambience?.set([]);
    fade(player, 0, () => {
      player.pause();
      if (!on) ambience?.pause();
    });
  };

  const firstClick = event => {
    // Leave the first click alone if it opens another tab or a file.
    if (event.target.closest?.('.music-toggle,[data-sound],.bird-spot,a[target="_blank"],a[download]')) return;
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

  onSkyChange(() => { if (on && !document.hidden) play(); });
  // Silent while the visitor is in another tab.
  document.addEventListener('visibilitychange', () => {
    if (!on) return;
    if (document.hidden) {
      audio.pause();
      ambience?.pause();
    } else play();
  });
  show();
  button.hidden = false;
}
