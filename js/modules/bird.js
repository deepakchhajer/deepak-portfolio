import { $, el, random } from './dom.js';
import { skyLight } from './sky.js';
import { swayAt } from './tree.js';

// A real mountain bluebird, cut out of a public domain photograph by Yellowstone National Park (see README.md).
// bluebird-poses.webp is a sheet of 8 by 4 pictures of it with its own head turned: 0-20 from looking up to beak in its
// feathers, 4 degrees apart; 21 and 22-28 the same with the eye closed (0, and 40 to 64 degrees); 29-31 singing.
const BIRD = 'assets/images/nature/bluebird-poses.webp', TWIG = 'assets/images/nature/perch.webp', ACROSS = 8, DOWN = 4;
const BODY = 488 / 542, FEET = [0.3246, 0.9004]; // How much of a picture's height is bird, and where it stands in it.
// Where its feet hold the wood, as parts of the picture: the bare branch of the tree, and the small branch for phones.
const ON_TREE = [0.262, 0.6135], ON_TWIG = [0.308, 0.528], TWIG_SHAPE = 220 / 520;
const SONG = 'assets/audio/bird-song.mp3', CHIRPS = '00111121122122212221222222222222222222222111000000'; // How far its beak opens, every 50 ms of the song.
const NOTE = new Path2D('M-3 6.500V-6.500L6.500-8.500V4.500A2.900 2.500 0 1 1 4.300 2.100V-5.300L-.8-4.200V6.500A2.900 2.500 0 1 1-3 4.100z');
const FEATHER = new Path2D('M-6 1.200C-3-2.400 3-2.600 7 0 3 2.200-2 2.600-6 1.200L-8 2.200z');
const phone = matchMedia('(max-width: 720px), (max-width: 950px) and (max-height: 500px)');

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
/** Which picture of the sheet: the head at `deg` degrees (up is less than 0), the eye shut, or the beak open (1 or 2). */
const pictureAt = (deg, shut, beak) => {
  if (beak) return beak === 1 ? 29 : deg < -13 ? 31 : 30;
  if (shut) return deg < 20 ? 21 : 22 + clamp(Math.round((deg - 40) / 4), 0, 6);
  return clamp(Math.round((deg + 16) / 4), 0, 20);
};
// What it does when it is clicked, one after the other. `at` gives its pose, by the time in ms since the click.
const ACTS = [
  { name: 'shy', time: 5400, at: age => { // It hides its beak in its feathers, peeks, and hides again.
    const hide = age < 2100 ? 1 : age < 3050 ? 0.42 : age < 4500 ? 1 : 0;
    return { deg: 62 * hide, shut: (age > 430 && age < 2120) || (age > 3330 && age < 4520), wide: 1 + 0.05 * hide, high: 1 - 0.07 * hide };
  } },
  { name: 'sing', time: 2600, at: age => {
    const loud = Number(CHIRPS[Math.floor(age / 50)] ?? 0), beak = loud && Math.sin(age / 36) < -0.5 ? loud - 1 : loud; // It trembles, as in a warble.
    return { deg: loud ? -16 : -9, beak, high: 1 + 0.018 * loud, wide: 1 + 0.014 * beak };
  } },
  { name: 'preen', time: 5000, at: age => { // It combs its feathers with its beak, in short bursts.
    const busy = age < 4500, comb = Math.sin(age / 330) > -0.35 ? Math.sin(age / 58) : 0;
    return { deg: busy ? 51 + 9 * comb : 0, shut: busy && age % 1900 > 1150, wide: busy ? 1.03 : 1, lean: busy ? 0.008 * comb : 0 };
  } },
  { name: 'ruffle', time: 2500, at: age => { // It shakes its feathers into place, then hops round to face the other way.
    const puff = Math.sin(Math.PI * clamp((age - 80) / 1050, 0, 1)), hop = clamp((age - 1350) / 360, 0, 1);
    return { deg: 6 * puff, shut: puff > 0.35, wide: 1 + 0.1 * puff, high: 1 + 0.05 * puff, lean: 0.055 * puff * Math.sin(age / 21), lift: 0.3 * Math.sin(Math.PI * hop) };
  } },
];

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
 * One small blue bird that sits on a branch of the sakura tree. It is a photograph, and it moves with the branch.
 * It blinks and looks about. Clicked or tapped, it is shy, sings, combs its feathers or shakes them: each time something else.
 * On phones the tree starts below the first screen, so there the bird has a small branch of its own beside the headline.
 */
export function addBird(garden) {
  const { pen, hero } = garden, bird = new Image(), branch = new Image();
  let sheet = null, wood = null, twig = null, tall = 0, broad = 0;
  let act = null, begun = 0, turn = 0, turned = false, facing = 1, bits = [], song = null, light = [1, 1, 1];
  let deg = 0, puffWide = 1, puffHigh = 1, last = 0, look = 0, nextLook = 0, blink = 0; // How it sits now, and what it looks at while nobody clicks.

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

  const spot = el('button', { type: 'button', className: 'bird-spot', ariaLabel: 'Blue bird: say hello', hidden: true });
  garden.canvas.after(spot);
  const note = i => ({ kind: 'note', start: begun + 260 + i * 430, time: 1700, x: facing * tall * 0.15 + random(-4, 4), y: -tall, goX: facing * random(6, 22), goY: -random(40, 58), size: tall * random(0.019, 0.026), turn: random(-0.25, 0.25) });
  const petal = i => ({ kind: 'petal', start: begun + 180 + i * 110, time: random(1700, 2500), x: random(-1, 1) * tall * 1.5, y: random(-2, 5), goX: -random(6, 40), goY: random(48, 92), size: random(9, 14), turn: random(0, 6.3), cell: i % 4 });
  const feather = () => ({ kind: 'feather', start: begun + 2300, time: 3600, x: facing * tall * 0.3, y: -tall * 0.5, goX: -18, goY: tall * 0.5 + random(50, 80), size: tall / 34, turn: random(0, 3) });
  spot.addEventListener('click', () => {
    const now = performance.now();
    if (act && now - begun < 700) return;
    act = ACTS[turn++ % ACTS.length];
    begun = now;
    turned = false;
    song?.pause();
    if (act.name === 'sing') {
      bits.push(...[0, 1, 2, 3].map(note));
      song ??= Object.assign(new Audio(SONG), { volume: 0.5 });
      song.currentTime = 0;
      song.play().catch(() => { /* Without sound it still opens its beak. */ });
    }
    if (act.name === 'preen') bits.push(feather());
    if (act.name === 'ruffle') bits.push(...[0, 1, 2, 3, 4, 5].map(petal));
  });
  /** How it sits at this moment. What it wants to do is followed softly, as a body does, so nothing jumps. */
  const pose = now => {
    const seconds = Math.min((now - last) / 1000, 0.1), age = now - begun;
    last = now;
    if (act && age > act.time) act = null;
    if (!act && now > nextLook) { // By itself it only looks about a little, and blinks.
      look = [0, 0, -5, 7, 13][Math.floor(random(0, 5))];
      nextLook = now + random(1600, 4800);
      blink = now + random(200, 1500);
    }
    if (act?.name === 'ruffle' && age > 1530 && !turned) { turned = true; facing = -facing; }
    const { deg: goal = 0, shut = false, beak = 0, wide = 1, high = 1, lean = 0, lift = 0 } = act ? act.at(age) : { deg: look, shut: now > blink && now < blink + 140, high: 1 + 0.008 * Math.sin(now / 620) };
    const near = 1 - Math.exp(-seconds / (act?.name === 'preen' && age > 400 && age < 4500 ? 0.035 : 0.085));
    deg += (goal - deg) * near;
    puffWide += (wide - puffWide) * near;
    puffHigh += (high - puffHigh) * near;
    return { picture: pictureAt(deg, shut, beak), lean, lift };
  };
  /** Music notes that rise, petals shaken from the branch, and a loose feather. `x` and `y` are where the feet are. */
  const scatter = (now, x, y) => {
    bits = bits.filter(bit => now < bit.start + bit.time);
    for (const bit of bits) {
      const t = (now - bit.start) / bit.time;
      if (t < 0) continue;
      const atX = x + bit.x + bit.goX * t + Math.sin(t * 7 + bit.turn) * 5, atY = y + bit.y + bit.goY * (bit.kind === 'note' ? 1 - (1 - t) ** 2 : t ** 1.3);
      pen.globalAlpha = Math.min(1, t * 8, (1 - t) * 3);
      if (bit.kind === 'petal') {
        garden.stamp(pen, bit.cell, atX, atY, bit.size, 0.5 + 0.5 * Math.abs(Math.cos(t * 5 + bit.turn)), bit.turn + t * 3);
        continue;
      }
      pen.save();
      if (bit.kind === 'feather') { // It rocks from side to side as it sinks.
        pen.translate(atX + Math.sin(t * 9 + bit.turn) * 12, atY);
        pen.rotate(Math.cos(t * 9 + bit.turn) * 0.8);
        pen.scale(bit.size, bit.size);
        pen.fillStyle = `rgb(${[132, 178, 240].map((part, n) => Math.round(part * (light[n] * 0.62 + 0.38))).join()})`;
        pen.fill(FEATHER);
        pen.restore();
        continue;
      }
      pen.translate(atX, atY);
      pen.rotate(bit.turn + Math.sin(t * 6) * 0.15);
      pen.scale(bit.size, bit.size);
      pen.lineWidth = 2.4;
      pen.lineJoin = 'round';
      pen.strokeStyle = '#173a6b';
      pen.stroke(NOTE);
      pen.fillStyle = '#fff';
      pen.fill(NOTE);
      pen.restore();
    }
    pen.globalAlpha = 1;
  };

  load(bird, BIRD);
  if (phone.matches) load(branch, TWIG);
  document.fonts?.ready.then(() => garden.refresh());

  return {
    resize(scale) {
      if (phone.matches && !branch.src) load(branch, TWIG); // The window became small.
      const waiting = phone.matches && !ready.has(branch) && !missing.has(branch); // Else it would jump from the tree to the branch.
      if (waiting) sheet = null;
      spot.hidden = true;
      if (waiting || !ready.has(bird) || !garden.tree) return;
      light = skyLight();
      twig = findTwig();
      wood = twig && inLight(branch, twig.wide * scale, twig.high * scale, light);
      tall = twig?.tall ?? Math.max(24, garden.tree.wide * 0.078);
      const cellHigh = tall / BODY, cellWide = (cellHigh * bird.naturalWidth * DOWN) / (bird.naturalHeight * ACROSS);
      broad = cellWide;
      sheet = inLight(bird, Math.round(cellWide * scale) * ACROSS, Math.round(cellHigh * scale) * DOWN, light);
      const { left, top, wide, high } = twig ?? garden.tree, [x, y] = twig ? ON_TWIG : ON_TREE, side = Math.max(46, broad * 1.25); // Easy to tap.
      Object.assign(spot.style, { left: `${left + x * wide - side / 2}px`, top: `${top + y * high - tall * 0.45 - side / 2}px`, width: `${side}px`, height: `${side}px` });
      spot.hidden = false;
    },
    over(now) {
      if (!sheet) return;
      const clock = now / 1000, { picture, lean, lift } = pose(now), landed = now - begun - 1710, high = tall / BODY;
      const jolt = act?.name === 'ruffle' && landed > 0 ? Math.exp(-landed / 260) * Math.sin(landed / 55) : 0; // The branch gives as it lands.
      let feetX, feetY;
      pen.save();
      if (twig) { // The branch moves a little about the edge of the page, and the bird with it.
        const { left, top, wide, high } = twig;
        pen.translate(left + wide, top + high * 0.5);
        if (garden.moving) pen.rotate(0.02 * jolt + 0.012 * Math.sin(clock * 0.9) + 0.005 * Math.sin(clock * 2.1));
        pen.translate(-wide, -high * 0.5);
        pen.drawImage(wood, 0, 0, wide, high);
        pen.translate(ON_TWIG[0] * wide, ON_TWIG[1] * high);
        [feetX, feetY] = [left + ON_TWIG[0] * wide, top + ON_TWIG[1] * high];
      } else {
        const { left, top, wide, high } = garden.tree, [x, y] = ON_TREE, [dx, dy] = swayAt(garden, x, y, now);
        [feetX, feetY] = [left + (x + dx) * wide, top + (y + dy) * high]; // The feet move with the branch.
        pen.translate(feetX, feetY);
      }
      pen.translate(0, -lift * tall);
      pen.rotate(lean);
      pen.scale(facing * puffWide, puffHigh);
      const cellWide = sheet.width / ACROSS, cellHigh = sheet.height / DOWN;
      pen.drawImage(sheet, (picture % ACROSS) * cellWide, Math.floor(picture / ACROSS) * cellHigh, cellWide, cellHigh, -FEET[0] * broad, -FEET[1] * high, broad, high);
      pen.restore();
      if (bits.length) scatter(now, feetX, feetY);
    },
  };
}
