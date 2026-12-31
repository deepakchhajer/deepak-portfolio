import { $ } from './dom.js';
import { skyLight } from './sky.js';
import { swayAt } from './tree.js';

// A real mountain bluebird, cut out of a public domain photograph by Yellowstone National Park (see README.md).
const BIRD = 'assets/images/nature/bluebird-photo.webp', TWIG = 'assets/images/nature/perch.webp';
const FEET = [0.315, 0.905]; // Where it stands, as parts of its picture.
// Where its feet hold the wood, as parts of the picture: the bare branch of the tree, and the small branch for phones.
const ON_TREE = [0.262, 0.6135], ON_TWIG = [0.308, 0.528], TWIG_SHAPE = 220 / 520;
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
 * One small blue bird that sits on a branch of the sakura tree. It is a photograph, so it keeps still and only moves with the branch.
 * On phones the tree starts below the first screen, so there the bird has a small branch of its own beside the headline.
 */
export function addBird(garden) {
  const { pen, hero } = garden, bird = new Image(), branch = new Image();
  let sheet = null, wood = null, twig = null, tall = 0, broad = 0;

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
    const feet = upright ? title.top - 13 : title.top + title.high * 0.6, room = upright ? feet - name.bottom - 5 : 34;
    if (room < 30 || wide < 120) return null;
    return { wide, high: wide * TWIG_SHAPE, left: garden.width - wide, top: feet - wide * TWIG_SHAPE * ON_TWIG[1], tall: Math.min(34, room) };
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
      tall = twig?.tall ?? Math.max(24, garden.tree.wide * 0.078);
      broad = (tall * bird.naturalWidth) / bird.naturalHeight;
      sheet = inLight(bird, broad * scale, tall * scale, light);
    },
    over(now) {
      if (!sheet) return;
      const clock = now / 1000;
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
      pen.drawImage(sheet, -FEET[0] * broad, -FEET[1] * tall, broad, tall);
      pen.restore();
    },
  };
}
