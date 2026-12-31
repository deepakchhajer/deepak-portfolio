import { random } from './dom.js';
import { sky, skyLight } from './sky.js';
import { swayAt } from './tree.js';

// bluebird.webp holds three 192 px cells: body, head, and head with closed eyes. Places inside a cell are measured in 160 steps.
const PICTURE = 'assets/images/nature/bluebird.webp', CELL = 192, STEPS = 160;
const [BODY, HEAD, ASLEEP] = [0, 1, 2], FEET = { x: 80, y: 137 }, NECK = { x: 92, y: 58 };
// Where its feet hold the bare branch, as parts of the tree picture.
const PERCH = [0.262, 0.6145];

/** One small blue bird that sits on a branch of the sakura tree. It breathes, looks around and blinks; at night it sleeps. */
export function addBird(garden) {
  const { pen } = garden, picture = new Image(), phase = random(0, 6);
  let sheet = null, cell = 0, size = 0, tinted = '', clock = 0;
  let look = 1, nod = 0, goalNod = 0, lookAt = 0, blinkAt = 0;

  /** The bird at the size it is shown, in a softened light of this hour. */
  const prepare = scale => {
    if (!picture.naturalWidth || !garden.tree) return;
    size = Math.max(40, garden.tree.wide * 0.15);
    const goal = Math.min(CELL, Math.round(size * scale)), light = skyLight().map(part => Math.round((part * 0.62 + 0.38) * 255)).join();
    if (goal === cell && light === tinted) return;
    cell = goal;
    tinted = light;
    sheet = document.createElement('canvas');
    sheet.width = cell * 3;
    sheet.height = cell;
    const ink = sheet.getContext('2d');
    ink.imageSmoothingQuality = 'high';
    ink.drawImage(picture, 0, 0, sheet.width, sheet.height);
    ink.globalCompositeOperation = 'multiply';
    ink.fillStyle = `rgb(${light})`;
    ink.fillRect(0, 0, sheet.width, sheet.height);
    ink.globalCompositeOperation = 'destination-in';
    ink.drawImage(picture, 0, 0, sheet.width, sheet.height);
  };
  const stamp = part => pen.drawImage(sheet, part * cell, 0, cell, cell, 0, 0, STEPS, STEPS);

  picture.src = PICTURE;
  picture.decode().then(() => garden.refresh(), () => { /* Without its picture the branch stays empty. */ });

  return {
    resize: prepare,
    step(seconds, now) {
      clock = now / 1000;
      const asleep = sky().time === 'night';
      if (clock > lookAt) { // Turns its head, or looks over its shoulder.
        look = !asleep && Math.random() < 0.3 ? -1 : 1;
        goalNod = asleep ? 0.16 : random(-0.14, 0.18);
        lookAt = clock + random(2, 6);
      }
      nod += (goalNod - nod) * Math.min(1, seconds * 5);
      if (clock > blinkAt + 0.15) blinkAt = clock + random(2, 6);
    },
    over(now) {
      if (!sheet || !garden.tree) return;
      const { left, top, wide, high } = garden.tree, [x, y] = PERCH, [dx, dy] = swayAt(garden, x, y, now), step = size / STEPS;
      const closed = sky().time === 'night' || (clock > blinkAt && clock < blinkAt + 0.15);
      pen.save();
      pen.translate(left + (x + dx) * wide, top + (y + dy) * high); // The feet move with the branch.
      pen.scale(-step, step * (1 + 0.012 * Math.sin(clock * 2 + phase))); // Faces the page, and breathes.
      pen.translate(-FEET.x, -FEET.y);
      stamp(BODY);
      pen.translate(NECK.x, NECK.y);
      pen.rotate(nod * look);
      pen.scale(look, 1);
      pen.translate(-NECK.x - (look < 0 ? 3 : 0), -NECK.y);
      stamp(closed ? ASLEEP : HEAD);
      pen.restore();
    },
  };
}
