import { $, $$ } from './dom.js';
import { recording } from './recordings.js';

/** Small footer buttons to listen to real rain and birdsong, alone, together or with the music. */
export function initSoundSwitch() {
  const holder = $('.sound-switch');
  if (!holder) return;
  for (const button of $$('button', holder)) {
    const sound = recording(button.dataset.sound);
    sound.watch(on => button.setAttribute('aria-pressed', String(on)));
    button.addEventListener('click', () => sound.want('button', button.getAttribute('aria-pressed') !== 'true'));
  }
  holder.hidden = false;
}
