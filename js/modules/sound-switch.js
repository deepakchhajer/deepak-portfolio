import { $$ } from './dom.js';
import { recording } from './recordings.js';

/** Buttons for real rain and birdsong, alone, together or with the music. They sit beside the music button, and on phones in the footer. */
export function initSoundSwitch() {
  for (const button of $$('[data-sound]')) {
    const sound = recording(button.dataset.sound);
    sound.watch(on => button.setAttribute('aria-pressed', String(on)));
    button.addEventListener('click', () => sound.want('button', button.getAttribute('aria-pressed') !== 'true'));
  }
  for (const holder of $$('.sound-pills,.sound-switch')) holder.hidden = false;
}
