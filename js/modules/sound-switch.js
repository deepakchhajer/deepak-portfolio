import { $, $$ } from './dom.js';
import { recording } from './recordings.js';
import { sky, onSkyChange } from './sky.js';

/**
 * On/off buttons for real rain and birdsong, alone, together or with the music. Both are in the footer, by the time of day.
 * A second rain button appears beside the music button while it rains on the page, or while the rain can still be heard.
 */
export function initSoundSwitch() {
  const footer = $('.sound-switch'), pill = $('.rain-pill');
  let heard = false;
  const place = () => { if (pill) pill.hidden = !heard && sky().weather !== 'rain'; };

  for (const button of $$('[data-sound]')) {
    const sound = recording(button.dataset.sound);
    sound.watch(on => button.setAttribute('aria-pressed', String(on)));
    button.addEventListener('click', () => sound.want('button', button.getAttribute('aria-pressed') !== 'true'));
  }
  recording('rain').watch(on => {
    heard = on;
    place();
  });
  onSkyChange(place);
  place();
  if (footer) footer.hidden = false;
}
