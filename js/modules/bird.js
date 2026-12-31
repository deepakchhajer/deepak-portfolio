import { $, random } from './dom.js';
import { sky, skyLight } from './sky.js';
import { swayAt } from './tree.js';

// bluebird.webp holds three 256 px cells: body, head, and head with closed eyes. Places inside a cell are measured in 160 steps.
const BIRD = 'assets/images/nature/bluebird.webp', TWIG = 'assets/images/nature/perch.webp', CELL = 256, STEPS = 160;
const [BODY, HEAD, ASLEEP] = [0, 1, 2], FEET = { x: 81, y: 137 }, NECK = { x: 99, y: 56 };
// Where its feet hold the wood, as parts of the picture: the bare branch of the tree, and the small branch for phones.
const ON_TREE = [0.262, 0.6135], ON_TWIG = [0.346, 0.52], TWIG_SHAPE = 220 / 520;
const phone = matchMedia('(max-width: 720px), (max-width: 950px) and (max-height: 500px)');

/** A picture in the light of this hour, at the size it is shown. */
const inLight = (picture, wide, high, light) => {
  const sheet = document.createElement('canvas'), ink = sheet.getContext('2d', { willReadFrequently: true });
  sheet.width = Math.round(wide);
  sheet.height = Math.round(high);
  ink.imageSmoothingQuality = 'high';
  ink.drawImage(picture, 0, 0, sheet.width, sheet.height);
  // Dot by dot: a multiplied fill would turn the soft, half-clear edges pale.
  const area = ink.getImageData(0, 0, sheet.width, sheet.height), { data } = area, [red, green, blue] = light.map(part => part * 0.62 + 0.38);
  for (let i = 0; i < data.length; i += 4) {
    data[i] *= red;
    data[i + 1] *= green;
    data[i + 2] *= blue;
  }
  ink.putImageData(area, 0, 0);
  return sheet;
};

/**
 * One small blue bird that sits on a branch of the sakura tree. It breathes, moves its head and blinks; at night it sleeps.
 * On phones the tree starts below the first screen, so there the bird has a small branch of its own beside the headline.
 */
export function addBird(garden) {
  const { pen, hero } = garden, bird = new Image(), branch = new Image(), phase = random(0, 6);
  let sheet = null, wood = null, twig = null, size = 0, clock = 0;
  let nod = 0, goalNod = 0, lookAt = 0, blinkAt = 0;

  const ready = new Set(), missing = new Set(); // A picture has its size before all of it has arrived, so its size does not tell.
  const load = (picture, address) => {
    picture.src = address;
    picture.decode().then(() => {
      ready.add(picture);
      garden.refresh();
    }, () => { // Decoration only: without its own picture the bird is left out, without the small branch it sits in the tree.
      missing.add(picture);
      garden.refresh();
    });
  };
  /** Where a part of the opening ends up in it, whatever its entrance animation is doing now. */
  const area = name => {
    const node = $(name, hero);
    if (!node) return null;
    let left = 0, top = 0;
    for (let at = node; at && at !== hero; at = at.offsetParent) { left += at.offsetLeft; top += at.offsetTop; }
    return { top, right: left + node.offsetWidth, bottom: top + node.offsetHeight, high: node.offsetHeight };
  };
  /** Room for the small branch: between the name and the headline, or beside the headline on a phone held sideways. */
  const findTwig = () => {
    if (!phone.matches) return null;
    const name = area('.name-pill'), title = area('.hero-title');
    if (!ready.has(branch) || !name || !title) return null;
    const upright = garden.width <= 720, wide = upright ? Math.min(300, garden.width * 0.667) : (garden.width - title.right) * 1.04;
    const feet = upright ? title.top - 13 : title.top + title.high * 0.6, room = upright ? feet - name.bottom - 5 : 33;
    if (room < 30 || wide < 120) return null;
    return { wide, high: wide * TWIG_SHAPE, left: garden.width - wide, top: feet - wide * TWIG_SHAPE * ON_TWIG[1], size: Math.min(46, room / 0.7) };
  };

  load(bird, BIRD);
  if (phone.matches) load(branch, TWIG);
  document.fonts?.ready.then(() => garden.refresh());

  return {
    resize(scale) {
      if (phone.matches && !branch.src) load(branch, TWIG); // The window became small.
      const waiting = phone.matches && !ready.has(branch) && !missing.has(branch); // Else it would jump from the tree to the branch.
      if (waiting) sheet = null;
      if (waiting || !ready.has(bird) || !garden.tree) return;
      const light = skyLight();
      twig = findTwig();
      wood = twig && inLight(branch, twig.wide * scale, twig.high * scale, light);
      size = twig?.size ?? Math.max(32, garden.tree.wide * 0.115);
      const cell = Math.min(CELL, Math.round(size * scale));
      sheet = inLight(bird, cell * 3, cell, light);
    },
    step(seconds, now) {
      clock = now / 1000;
      if (clock > lookAt) {
        goalNod = sky().time === 'night' ? 0.13 : random(-0.13, 0.12);
        lookAt = clock + random(1.6, 5);
      }
      nod += (goalNod - nod) * Math.min(1, seconds * 7);
      if (clock > blinkAt + 0.15) blinkAt = clock + random(2, 6);
    },
    over(now) {
      if (!sheet) return;
      const step = size / STEPS, cell = sheet.height, asleep = sky().time === 'night' || (clock > blinkAt && clock < blinkAt + 0.15);
      const stamp = part => pen.drawImage(sheet, part * cell, 0, cell, cell, 0, 0, STEPS, STEPS);
      pen.save();
      if (twig) { // The branch moves a little about the edge of the page, and the bird with it.
        const { left, top, wide, high } = twig;
        pen.translate(left + wide, top + high * 0.5);
        if (garden.moving) pen.rotate(0.012 * Math.sin(clock * 0.9) + 0.005 * Math.sin(clock * 2.1));
        pen.translate(-wide, -high * 0.5);
        pen.drawImage(wood, 0, 0, wide, high);
        pen.translate(ON_TWIG[0] * wide, ON_TWIG[1] * high);
      } else {
        const { left, top, wide, high } = garden.tree, [x, y] = ON_TREE, [dx, dy] = swayAt(garden, x, y, now);
        pen.translate(left + (x + dx) * wide, top + (y + dy) * high); // The feet move with the branch.
      }
      pen.scale(-step, step * (1 + 0.01 * Math.sin(clock * 2 + phase))); // Faces the page, and breathes.
      pen.translate(-FEET.x, -FEET.y);
      stamp(BODY);
      pen.translate(NECK.x, NECK.y);
      pen.rotate(nod);
      pen.translate(-NECK.x, -NECK.y);
      stamp(asleep ? ASLEEP : HEAD);
      pen.restore();
    },
  };
}
