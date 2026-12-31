import { random } from './dom.js';
import { sky, skyLight, onSkyChange } from './sky.js';
import { swayAt } from './tree.js';

// birds.webp has one row for each kind. Its cells are 192 px, and places inside a cell are measured in 160 steps.
const PICTURE = 'assets/images/nature/birds.webp', CELL = 192, STEPS = 160;
const [BODY, HEAD, ASLEEP, FLYING, WING, FAR_WING] = [0, 1, 2, 3, 4, 5];
const FEET = { x: 80, y: 137 }, NECK = { x: 92, y: 58 }, MIDDLE = { x: 86, y: 80 }, SHOULDER = { x: 90, y: 72 }, ROOT = { x: 84, y: 126 };
// speed: measured in garden.unit a second. beats: wing beats a second. glide: share of the flight without a beat. rest: seconds between two flights.
const KINDS = {
  robin: { row: 0, count: 3, speed: 1.6, beats: 4.2, glide: 0.35, rest: [8, 15] },
  bluebird: { row: 1, count: 3, speed: 1.7, beats: 4.2, glide: 0.35, rest: [8, 15] },
  oriole: { row: 2, count: 3, speed: 1.6, beats: 3.6, glide: 0.4, rest: [9, 16] },
  dove: { row: 3, count: 3, speed: 1.5, beats: 3, glide: 0.5, rest: [8, 15], size: 1.12 },
  swallow: { row: 4, count: 4, speed: 2.4, beats: 4, glide: 0.65, rest: [5, 10], size: 0.95 },
  finch: { row: 5, count: 4, speed: 1.3, beats: 4.6, glide: 0.2, rest: [14, 24], size: 0.86, near: true }, // Stays close to the tree.
  owl: { row: 6, count: 2, speed: 1.2, beats: 1.7, glide: 0.6, rest: [14, 26], size: 1.1 },
};
const CLEAR = { morning: 'robin', day: 'bluebird', evening: 'oriole' };
// Where to sit, as parts of the tree picture: on the blossom, and on the bare branch below it.
const TOPS = [[0.18, 0.256], [0.405, 0.148], [0.29, 0.212], [0.105, 0.37]], BRANCH = [[0.29, 0.615], [0.235, 0.612], [0.345, 0.619], [0.398, 0.625]];

const kindNow = () => {
  const { time, weather } = sky();
  return time === 'night' ? 'owl' : { rain: 'finch', windy: 'swallow', cloudy: 'dove' }[weather] ?? CLEAR[time];
};
const ease = t => t * t * (3 - 2 * t);

/**
 * Birds in the sakura tree. They sit, look around and blink, and now and then take a slow round through the sky.
 * The kind suits the hour and the weather; when that changes, one kind flies off and the next arrives.
 */
export function addBirds(garden) {
  const { pen } = garden, picture = new Image(), flock = [];
  let sheet = null, cell = 0, size = 0, tinted = '', kind = '', nextTrip = 0, clock = 0;

  /** The birds at the size they are shown, in a softened light of this hour. */
  const prepare = scale => {
    if (!picture.naturalWidth || !garden.tree) return;
    size = Math.max(40, garden.tree.wide * 0.125);
    const goal = Math.min(CELL, Math.round(size * 1.12 * scale)), light = skyLight().map(part => Math.round((part * 0.62 + 0.38) * 255)).join();
    if (goal === cell && light === tinted) return;
    cell = goal;
    tinted = light;
    sheet = document.createElement('canvas');
    sheet.width = cell * (picture.naturalWidth / CELL);
    sheet.height = cell * (picture.naturalHeight / CELL);
    const ink = sheet.getContext('2d');
    ink.imageSmoothingQuality = 'high';
    ink.drawImage(picture, 0, 0, sheet.width, sheet.height);
    ink.globalCompositeOperation = 'multiply';
    ink.fillStyle = `rgb(${light})`;
    ink.fillRect(0, 0, sheet.width, sheet.height);
    ink.globalCompositeOperation = 'destination-in';
    ink.drawImage(picture, 0, 0, sheet.width, sheet.height);
  };

  /** Where the feet are on a perch right now; it moves with the tree. */
  const seat = ([x, y], now) => {
    const { left, top, wide, high } = garden.tree, [dx, dy] = swayAt(garden, x, y, now);
    return { x: left + (x + dx) * wide, y: top + (y + dy) * high };
  };
  const perches = () => (kind === 'owl' ? [BRANCH[1], BRANCH[2], ...TOPS] : kind === 'finch' ? [...BRANCH, ...TOPS] : [TOPS[0], BRANCH[0], TOPS[1], TOPS[2], BRANCH[1], TOPS[3], BRANCH[2]]);
  /** A free perch. On narrow screens the top of the tree comes first: the quick links cover the rest. */
  const freePerch = any => {
    const all = garden.narrow ? [...TOPS] : perches(), free = all.filter(perch => !flock.some(bird => bird.perch === perch || bird.next === perch));
    return free[any ? Math.floor(Math.random() * Math.min(free.length, 4)) : 0] ?? all[0];
  };
  const addBird = perch => {
    const bird = {
      kind, perch, next: null, x: 0, y: 0, vx: 0, vy: 0, facing: Math.random() < 0.6 ? -1 : 1, state: 'sit', wait: 0, route: [], away: 1, goalAway: 1, leaving: false, arriving: false, seen: 1,
      beat: random(0, 6), glide: 0, gliding: false, turnAt: 0, spread: 0.5, tilt: 0,
      phase: random(0, 6), look: 1, nod: 0, goalNod: 0, lookAt: clock + random(0.5, 3), blinkAt: clock + random(1, 5), blinkFor: 0.14, hopAt: clock + random(4, 12), hop: 1, shakeAt: clock + random(3, 9),
    };
    flock.push(bird);
    return bird;
  };
  const between = (from, to) => random(garden.width * from, garden.width * to);
  const height = () => {
    const { top, bottom } = garden.sky;
    return random(top, Math.max(top + 10, bottom));
  };
  /** The last place before landing: beside the tree, above the perch. */
  const approach = perch => {
    const { left, top, wide, high } = garden.tree;
    return { x: left + perch[0] * wide - garden.unit * 1.5, y: Math.max(garden.sky.top, top + perch[1] * high - garden.unit * 0.7), away: 1 };
  };
  const start = (bird, route, wait) => Object.assign(bird, { route, wait, state: 'wait' });

  /** Some or all of them take the same round, one after the other. */
  const trip = () => {
    const manner = KINDS[kind], home = flock.filter(bird => bird.state === 'sit' && !bird.leaving);
    if (!home.length) return;
    const { tree, unit } = garden, many = kind === 'swallow' || kind === 'dove' ? home.length : Math.ceil(Math.random() * Math.min(2, home.length));
    const round = manner.near
      ? [{ x: tree.left - unit * random(1.2, 2.2), y: tree.top + tree.high * random(0.1, 0.35), away: 0.9 }]
      : [{ x: between(0.55, 0.7), y: height(), away: 0.85 }, { x: between(0.08, 0.3), y: height(), away: random(0.55, 0.7) }, { x: between(0.3, 0.55), y: height(), away: random(0.65, 0.85) }];
    home.sort(() => Math.random() - 0.5).slice(0, many).forEach((bird, i) => {
      bird.next = freePerch(true);
      const aside = { x: random(-0.7, 0.7) * unit, y: random(-0.3, 0.3) * unit };
      start(bird, [...round.map(place => ({ ...place, x: place.x + aside.x, y: Math.max(garden.sky.top, place.y + aside.y) })), approach(bird.next)], i * random(0.5, 0.9));
    });
  };

  /** The right kind for this sky. The first birds are already sitting there; later ones come flying. */
  const settle = first => {
    const goal = kindNow();
    if (goal === kind || !garden.tree) return;
    for (const bird of flock) {
      bird.leaving = true;
      bird.next = null;
      if (bird.state === 'sit' || bird.state === 'wait') bird.perch = [...bird.perch]; // Its place is free from now on.
      start(bird, [{ x: between(0.3, 0.6), y: height(), away: 0.8 }, { x: -size * 2, y: garden.sky.top, away: 0.6 }], bird.state === 'sit' ? random(0, 1.2) : 0);
      if (bird.vx || bird.vy) bird.state = 'fly';
    }
    kind = goal;
    for (let i = 0; i < (garden.narrow ? Math.min(3, KINDS[kind].count) : KINDS[kind].count); i++) {
      const bird = addBird(freePerch());
      if (first) continue;
      bird.x = -size * (1.5 + i);
      bird.y = height();
      bird.vx = garden.unit;
      bird.away = 0.6;
      bird.facing = 1;
      start(bird, [{ x: between(0.3, 0.5), y: height(), away: 0.75 }, approach(bird.perch)], 1.5 + i * 0.8);
      bird.outside = bird.arriving = true;
    }
    nextTrip = clock + (first ? 3 : 14);
  };

  const sit = (bird, seconds) => {
    if (clock > bird.lookAt) { // Turns its head, or looks over its shoulder.
      bird.look = Math.random() < 0.3 ? -1 : 1;
      bird.goalNod = random(-0.16, 0.2);
      bird.lookAt = clock + random(1.2, 4.5);
    }
    bird.nod += (bird.goalNod - bird.nod) * Math.min(1, seconds * 9);
    if (clock > bird.blinkAt + bird.blinkFor) {
      const sleepy = bird.kind === 'owl' || bird.kind === 'finch';
      bird.blinkAt = clock + random(2, 6);
      bird.blinkFor = sleepy ? random(0.5, 1.8) : 0.14;
    }
    if (clock > bird.hopAt) { // A small hop, sometimes to face the other way.
      if (bird.kind !== 'owl') {
        bird.hop = 0;
        if (Math.random() < 0.5) bird.facing *= -1;
      }
      bird.hopAt = clock + random(6, 16);
    }
    bird.hop = Math.min(1, bird.hop + seconds * 3.6);
    if (clock > bird.shakeAt + 0.6) bird.shakeAt = clock + random(5, 13);
  };
  const beat = (bird, seconds, manner, effort) => { // effort: 1 keeps the wings beating, as when taking off, climbing and landing.
    if (clock > bird.turnAt) {
      bird.gliding = Math.random() < manner.glide;
      bird.turnAt = clock + (bird.gliding ? random(0.7, 1.9) : random(0.6, 1.4));
    }
    bird.glide += ((bird.gliding && !effort ? 1 : 0) - bird.glide) * Math.min(1, seconds * 5);
    bird.beat += seconds * manner.beats * (1 + effort * 0.35) * Math.PI * 2;
    const stroke = 0.16 + 0.8 * Math.cos(bird.beat);
    bird.spread = stroke + (0.42 + 0.05 * Math.sin(clock * 2 + bird.phase) - stroke) * bird.glide;
  };
  const fly = (bird, seconds) => {
    const manner = KINDS[bird.kind], [goal] = bird.route, gap = { x: goal.x - bird.x, y: goal.y - bird.y }, far = Math.hypot(gap.x, gap.y) || 1;
    const hurry = bird.leaving || (bird.arriving && bird.route.length > 1) ? 1.8 : 1; // The changeover should not leave the tree empty for long.
    const speed = garden.unit * manner.speed * hurry, turn = Math.min(1, seconds * 1.5);
    bird.vx += ((gap.x / far) * speed - bird.vx) * turn;
    bird.vy += ((gap.y / far) * speed + Math.sin(clock * 1.3 + bird.phase) * speed * 0.12 - bird.vy) * turn;
    bird.x += bird.vx * seconds;
    bird.y += bird.vy * seconds;
    bird.away += (goal.away - bird.away) * Math.min(1, seconds * 0.6);
    if (Math.abs(bird.vx) > speed * 0.15) bird.facing = Math.sign(bird.vx);
    beat(bird, seconds, manner, bird.vy < -speed * 0.2 ? 1 : 0);
    bird.tilt += (Math.max(-0.45, Math.min(0.35, bird.vy / speed * 0.6)) - bird.tilt) * Math.min(1, seconds * 4);
    if (far > garden.unit * 0.9) return;
    bird.route.shift();
    if (bird.route.length) return;
    if (bird.leaving) { bird.state = 'gone'; return; }
    Object.assign(bird, { state: 'land', part: 0, from: { x: bird.x, y: bird.y, vx: bird.vx, vy: bird.vy } });
    const spot = seat(bird.perch, clock * 1000);
    bird.long = Math.max(1.1, Math.min(2.4, (Math.hypot(spot.x - bird.x, spot.y - bird.y) * 1.7) / speed));
  };
  /** A smooth curve from the flight to the perch, slower and slower. */
  const land = (bird, seconds, now) => {
    const { from, long } = bird, spot = seat(bird.perch, now), lift = size * 0.36;
    bird.part = Math.min(1, bird.part + seconds / long);
    const t = bird.part, t2 = t * t, t3 = t2 * t, start = 2 * t3 - 3 * t2 + 1, end = 1 - start, push = (t3 - 2 * t2 + t) * long, brake = t3 - t2;
    const x = start * from.x + end * spot.x + push * from.vx + brake * garden.unit * 0.5, y = start * from.y + end * (spot.y - lift) + push * from.vy - brake * garden.unit * 0.3;
    if (Math.abs(x - bird.x) > 0.2) bird.facing = Math.sign(x - bird.x);
    bird.x = x;
    bird.y = y;
    bird.away += (1 - bird.away) * Math.min(1, seconds * 2.5);
    beat(bird, seconds, KINDS[bird.kind], t > 0.35 ? 1 : 0);
    bird.tilt += (-0.5 * ease(t) - bird.tilt) * Math.min(1, seconds * 5); // Leans back to brake.
    if (t < 1) return;
    nextTrip = Math.max(nextTrip, clock + random(...KINDS[kind].rest)); // First a good rest.
    Object.assign(bird, { state: 'sit', arriving: false, vx: 0, vy: 0, tilt: 0, away: 1, hop: 0.6, look: 1, lookAt: clock + 0.6, hopAt: clock + random(5, 12) });
  };

  const stamp = (bird, part, x = 0, y = 0) => pen.drawImage(sheet, part * cell, KINDS[bird.kind].row * cell, cell, cell, x, y, STEPS, STEPS);
  const drawSitting = (bird, now) => {
    const spot = seat(bird.perch, now), step = (size * (KINDS[bird.kind].size ?? 1)) / STEPS, owl = bird.kind === 'owl', wet = bird.kind === 'finch';
    const shaking = wet && clock > bird.shakeAt && clock < bird.shakeAt + 0.5 ? Math.sin(clock * 70) * 0.06 : 0;
    pen.save();
    pen.translate(spot.x, spot.y - Math.sin(bird.hop * Math.PI) * size * 0.12);
    pen.rotate(shaking);
    pen.scale(step * (owl ? 1 : bird.facing) * (wet ? 1.07 : 1), step * (1 + 0.013 * Math.sin(clock * 2.4 + bird.phase)));
    pen.translate(-FEET.x, -FEET.y);
    stamp(bird, BODY);
    pen.translate(owl ? 80 : NECK.x, NECK.y);
    if (owl) {
      pen.translate(bird.nod * 34, 0);
      pen.rotate(bird.nod * 0.8);
      pen.translate(-80, -NECK.y);
    } else {
      pen.rotate(bird.nod * bird.look);
      pen.scale(bird.look, 1);
      pen.translate(-NECK.x - (bird.look < 0 ? 3 : 0), -NECK.y);
    }
    stamp(bird, clock > bird.blinkAt && clock < bird.blinkAt + bird.blinkFor ? ASLEEP : HEAD);
    pen.restore();
  };
  const drawFlying = bird => {
    const step = (size * 1.08 * bird.away * (KINDS[bird.kind].size ?? 1)) / STEPS;
    const wing = (part, shift) => {
      pen.save();
      pen.translate(SHOULDER.x + shift, SHOULDER.y);
      pen.transform(1, 0, 0.16 - bird.spread * 0.16, bird.spread, 0, 0); // Up, flat and down again; a little forward on the way down.
      stamp(bird, part, -ROOT.x, -ROOT.y);
      pen.restore();
    };
    pen.save();
    pen.translate(bird.x, bird.y - bird.spread * size * 0.035);
    pen.globalAlpha = bird.seen;
    pen.scale(step * bird.facing, step);
    pen.rotate(bird.tilt);
    pen.translate(-MIDDLE.x, -MIDDLE.y);
    wing(FAR_WING, 9);
    stamp(bird, FLYING);
    wing(WING, 0);
    pen.restore();
  };

  onSkyChange(() => { if (sheet) settle(false); });
  picture.src = PICTURE;
  picture.decode().then(() => garden.refresh(), () => { /* Without their picture the birds stay away. */ });

  return {
    resize(scale) {
      clock = performance.now() / 1000;
      prepare(scale);
      if (sheet && !kind) settle(true);
    },
    step(seconds, now) {
      if (!sheet) return;
      clock = now / 1000;
      for (const bird of flock) {
        if (bird.state === 'fly') fly(bird, seconds);
        else if (bird.state === 'land') land(bird, seconds, now);
        else sit(bird, seconds);
        bird.seen += ((garden.worded(bird.x, bird.y) ? 0.28 : 1) - bird.seen) * Math.min(1, seconds * 4); // Faint behind words, so they stay easy to read.
        if (bird.state !== 'wait' || (bird.wait -= seconds) > 0) continue;
        if (!bird.outside) { // Off it goes, from where it sits.
          const spot = seat(bird.perch, now);
          Object.assign(bird, { x: spot.x, y: spot.y - size * 0.36, vx: -garden.unit * 0.5, vy: -garden.unit * 0.8 });
        }
        Object.assign(bird, { state: 'fly', perch: bird.next ?? bird.perch, next: null, outside: false, gliding: false, glide: 0, turnAt: clock + 1.2 });
      }
      for (let i = flock.length - 1; i >= 0; i--) if (flock[i].state === 'gone') flock.splice(i, 1);
      if (clock < nextTrip) return;
      if (flock.every(bird => bird.state === 'sit')) {
        trip();
        nextTrip = clock + random(...KINDS[kind].rest) + 12;
      }
    },
    over(now) {
      if (!sheet) return;
      for (const bird of flock) {
        if (bird.state === 'sit' || (bird.state === 'wait' && !bird.outside)) drawSitting(bird, now);
        else if (bird.state === 'fly' || bird.state === 'land') drawFlying(bird);
      }
    },
  };
}
