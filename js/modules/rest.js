import { $ } from './dom.js';
import { skyLight } from './sky.js';
import { wind } from './wind.js';

// dreamer.webp: 5 by 3 pictures, of which 13 are one slow breath, played there and back.
// tall-grass.webp: 8 tufts in a row; the last two have daisies.
const FOLDER = 'assets/images/rest/', ACROSS = 5, DOWN = 3, LAST = 12, BREATH = 5200, TUFTS = 8;
const GROUND = 0.72; // How far down in the picture he touches the grass.
// Where the grass stands, in parts of the picture: the line behind him, and the line in front of him. It hides his edges, never his face.
const BEHIND = [[-0.06, 0.52], [0.06, 0.40], [0.18, 0.44], [0.34, 0.47], [0.46, 0.42], [0.56, 0.28], [0.64, 0.17], [0.74, 0.30], [0.86, 0.42], [1.05, 0.50]];
const BEFORE = [[-0.06, 0.98], [0.05, 1.05], [0.15, 1.08], [0.27, 1.03], [0.38, 1.10], [0.47, 0.98], [0.60, 0.90], [0.78, 0.88], [0.92, 0.86], [1.06, 0.80]];

/** Height of a line at x. */
const along = (line, x) => {
  const next = Math.max(1, line.findIndex(([at]) => at >= x)), [x0, y0] = line[next - 1], [x1, y1] = line[next];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
};

/** By day somebody sleeps in the tall grass. When it rains he is not there. Fetched only when he is. */
export function addRest(garden) {
  const { pen, hero } = garden, marker = $('.hero-rest', hero), figure = new Image(), grass = new Image();
  let sleeper = null, blades = null, behind = [], before = [], asked = false, arrived = false;

  const load = () => {
    if (asked) return;
    asked = true;
    figure.src = `${FOLDER}dreamer.webp`;
    grass.src = `${FOLDER}tall-grass.webp`;
    Promise.all([figure.decode(), grass.decode()]).then(() => {
      arrived = true;
      garden.refresh();
    }, () => { /* Without the pictures the grass is simply empty. */ });
  };
  /** A sheet at the size it is shown, in the light of this hour. */
  const fit = (picture, wide, high) => {
    const sheet = document.createElement('canvas'), ink = sheet.getContext('2d'), [, light] = skyLight();
    sheet.width = Math.round(wide);
    sheet.height = Math.round(high);
    ink.imageSmoothingQuality = 'high';
    ink.drawImage(picture, 0, 0, sheet.width, sheet.height);
    if (light < 1) {
      ink.globalCompositeOperation = 'source-atop';
      ink.fillStyle = `rgba(20,32,48,${1 - light})`;
      ink.fillRect(0, 0, sheet.width, sheet.height);
    }
    return sheet;
  };
  // Repeatable numbers, so the grass stays the same after every resize.
  const seeded = seed => () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const sow = () => {
    const { left, top, wide, high } = garden.rest, next = seeded(2203), few = wide < 240 ? 0.7 : 1; // Small screens: fewer and larger tufts, which are quicker to draw.
    const row = (line, count, drop, tall, daisies) => Array.from({ length: Math.round(count * few) }, (_, i) => {
      const x = -0.05 + (1.1 * (i + next() * 0.8)) / Math.round(count * few), size = wide * tall * (0.75 + next() * 0.5) * (few < 1 ? 1.1 : 1), flower = next() < daisies;
      return { x: left + x * wide, y: top + (along(line, x) + drop * next()) * high, size, cell: flower ? 6 + Math.floor(next() * 2) : Math.floor(next() * 6), flip: next() < 0.5 ? -1 : 1 };
    }).sort((a, b) => a.y - b.y);
    behind = row(BEHIND, 30, 0.12, 0.125, 0.12);
    before = [...row(BEFORE, 32, 0.08, 0.105, 0.14), ...row(BEFORE, 20, 0.30, 0.12, 0.3)].sort((a, b) => a.y - b.y);
  };
  const tuft = ({ x, y, size, cell, flip }, seconds) => {
    const lean = garden.moving ? wind(x + y, seconds) * 0.55 - 0.22 * Math.exp(-(((x - garden.gust) / 130) ** 2)) : -0.08;
    pen.save();
    pen.transform(flip, 0, -lean, 1, x, y);
    pen.drawImage(blades, (cell * blades.width) / TUFTS, 0, blades.width / TUFTS, blades.height, -size / 2, -size * 1.25, size, size * 1.25);
    pen.restore();
  };

  const person = { y: 0 };
  person.draw = now => {
    const { left, top, wide, high } = garden.rest, seconds = now / 1000, across = sleeper.width / ACROSS, down = sleeper.height / DOWN;
    const turn = garden.moving ? (now % BREATH) / BREATH : 0, cell = Math.round((1 - Math.abs(turn * 2 - 1)) * LAST); // The pictures already slow down at both ends.
    for (const one of behind) tuft(one, seconds);
    pen.drawImage(sleeper, (cell % ACROSS) * across, Math.floor(cell / ACROSS) * down, across, down, left, top, wide, high);
    for (const one of before) tuft(one, seconds);
  };

  const layer = {
    things: [],
    resize(scale) {
      layer.things = [];
      if (!garden.rest || !marker) return;
      load();
      if (!arrived) return;
      const { top, wide, high } = garden.rest;
      sleeper = fit(figure, Math.round(wide * scale) * ACROSS, Math.round(high * scale) * DOWN);
      blades = fit(grass, Math.round(wide * 0.15 * scale) * TUFTS, wide * 0.15 * 1.25 * scale);
      sow();
      person.y = top + high * GROUND;
      layer.things = [person];
    },
  };
  return layer;
}
