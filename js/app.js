// Entry point. Each feature starts on its own, so a fault in one cannot stop the others.
import { initNavigation } from './modules/navigation.js';
import { initGallery } from './modules/gallery.js';
import { initViewer } from './modules/viewer.js';
import { initReveal } from './modules/reveal.js';
import { initSectionCuts } from './modules/section-cuts.js';
import { initPointerEffects } from './modules/pointer-effects.js';
import { initPetals, initBoughs } from './modules/petals.js';
import { initMeadow } from './modules/meadow.js';
import { initCharacter } from './modules/character.js';
import { initCursor } from './modules/cursor.js';
import { initMusic } from './modules/music.js';
import { initBooking } from './modules/booking.js';
import { initFooter } from './modules/footer.js';
import { initPage } from './modules/page.js';

for (const start of [initPage, initNavigation, initGallery, initViewer, initReveal, initSectionCuts, initPointerEffects, initPetals, initBoughs, initMeadow, initCharacter, initCursor, initMusic, initBooking, initFooter]) {
  try { start(); } catch (error) { console.error(`${start.name} failed`, error); }
}
