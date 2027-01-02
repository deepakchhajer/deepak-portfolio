// Entry point. Each feature starts on its own, so a fault in one cannot stop the others.
import { initNavigation } from './modules/navigation.js';
import { initGallery } from './modules/gallery.js';
import { initProjects } from './modules/projects.js';
import { initViewer } from './modules/viewer.js';
import { initReveal } from './modules/reveal.js';
import { initSectionCuts } from './modules/section-cuts.js';
import { initPointerEffects } from './modules/pointer-effects.js';
import { initCursor } from './modules/cursor.js';
import { initMusic } from './modules/music.js';
import { initBooking } from './modules/booking.js';
import { initContact } from './modules/contact.js';
import { initFooter } from './modules/footer.js';
import { initSkySwitch } from './modules/sky-switch.js';
import { initSoundSwitch } from './modules/sound-switch.js';
import { initRainSwitch } from './modules/rain-switch.js';
import { initPage } from './modules/page.js';

for (const start of [initPage, initNavigation, initGallery, initProjects, initViewer, initReveal, initSectionCuts, initPointerEffects, initCursor, initMusic, initBooking, initContact, initFooter, initSkySwitch, initRainSwitch, initSoundSwitch]) {
  try { start(); } catch (error) { console.error(`${start.name} failed`, error); }
}

// Moving decoration is fetched separately: if one of its files does not arrive, the rest of the page still works.
const SCENERY = { garden: 'initGarden', rain: 'initRain', stars: 'initStars', boughs: 'initBoughs', meadow: 'initMeadow', character: 'initCharacter' };
for (const [file, start] of Object.entries(SCENERY)) {
  import(`./modules/${file}.js`).then(module => module[start]()).catch(error => console.error(`${start} failed`, error));
}
