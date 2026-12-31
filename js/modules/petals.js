import { random } from './dom.js';
import { windForce } from './wind.js';

const KINDS = [6, 0, 4, 7, 2, 8, 1, 9, 5, 3]; // Cells of petals.webp: 0-3 petals, 4-5 blossoms, 6-9 leaves, 10-11 grass.
const FALLING = [0, 6, 1, 4, 2, 8, 3, 7, 0, 5, 1, 9];

/**
 * Petals and leaves. Some rest on the hills: a breeze stirs them, and a click or tap sends one hopping elsewhere on the
 * grass. Others leave the tree, cross the garden with the wind and settle on the grass.
 */
export function addPetals(garden) {
  const { hero, canvas, pen, stamp, shade, moving, pointer } = garden, root = document.documentElement;
  const ground = canvas.cloneNode(); // The still layer: small petals.
  canvas.before(ground);
  let resting = [], loose = [], nextLeaf = 0, turn = 0, wide = 0;

  // Repeatable numbers, so the ground looks the same after every resize.
  const seeded = seed => () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  /** Plants the grass tufts, and draws a scatter of small fallen petals once behind everything that moves. */
  const layGround = scale => {
    const { width, height, tree } = garden, next = seeded(77), small = width < 700, middle = tree ? tree.x : width * 0.8;
    ground.width = canvas.width;
    ground.height = canvas.height;
    const ink = ground.getContext('2d');
    ink.scale(scale, scale);
    for (let i = 0; i < (small ? 330 : 900); i++) {
      const x = next() * width, top = garden.grassTop(x) - 14, y = top + next() ** 0.8 * (height - top), near = Math.max(0, (y - height * 0.2) / (height * 0.8));
      const tuft = i % 6 === 0;
      // Petals gather towards the tree and the foreground.
      if (!tuft && next() > 0.25 + 0.5 * near + 0.45 * Math.max(0, 1 - Math.abs(x - middle) / (width * 0.4))) continue;
      const cell = tuft ? 10 + Math.floor(next() * 2) : KINDS[Math.floor(next() * KINDS.length)], lie = next() * 6.3, mix = next();
      const size = tuft ? (16 + 46 * near) * (0.7 + mix * 0.6) : (4 + 11 * near) * (0.8 + mix * 0.6), clear = garden.free(x, y) ? 1 : 0.35;
      if (tuft) garden.plant(x, y, size, { cell, alpha: 0.62 * clear, bend: (mix - 0.5) * 0.2 });
      else {
        shade(ink, x + 1, y + size * 0.14, size * 1.1, size * 0.5, 0.34 * clear);
        ink.globalAlpha = 0.85 * clear;
        stamp(ink, cell, x, y, size, 0.55, lie);
      }
    }
  };

  /** A spot on open grass, away from the words, optionally far from where the petal is now. */
  const spot = from => {
    const { width, height } = garden;
    let x = 0, y = 0;
    for (let tries = 0; tries < 60; tries++) {
      x = random(16, width - 16);
      y = random(garden.grassTop(x), height - 14);
      const far = !from || Math.hypot(x - from.x, y - from.y) > Math.min(width, height) * 0.3;
      const crowded = resting.some(other => other !== from && Math.hypot(other.x - x, other.y - y) < 26);
      if (far && !crowded && garden.free(x, y)) break;
    }
    return { x, y };
  };
  // Nearer the bottom of the picture is nearer the viewer, so petals there are larger.
  const sizeAt = y => 9 + garden.unit * 0.07 + (5 + garden.unit * 0.24) * Math.max(0, Math.min(1, (y - garden.height * 0.3) / (garden.height * 0.7)));
  const sizeOf = petal => petal.scale * sizeAt(petal.y);
  const make = i => {
    const petal = { ...spot(), kind: KINDS[i % KINDS.length], scale: random(0.8, 1.2), turn: random(0, 6.3), phase: random(0, 6.3), pushX: 0, pushY: 0, lift: 0, rise: 0, hop: null };
    petal.draw = now => {
      const size = sizeOf(petal), air = Math.min(petal.lift / 40, 1), rock = moving ? Math.sin(now / 900 + petal.phase) * 0.07 : 0;
      shade(pen, petal.x + 2, petal.y + size * 0.16, size * 1.05, size * 0.5, 0.36 * (1 - air * 0.7));
      stamp(pen, petal.kind, petal.x, petal.y - petal.lift, size, 0.62 + 0.38 * air, petal.turn + rock); // Flat on the ground, upright in the air.
    };
    return petal;
  };
  const move = (petal, seconds, now) => {
    if (petal.hop) {
      const { from, to, start, time, high } = petal.hop, t = Math.min((now - start) / time, 1), ease = t * t * (3 - 2 * t);
      petal.x = from.x + (to.x - from.x) * ease;
      petal.y = from.y + (to.y - from.y) * ease;
      petal.lift = Math.sin(Math.PI * t) * high;
      petal.turn += seconds * 6 * (1 - t);
      if (t === 1) { petal.hop = null; petal.lift = 0; }
      return;
    }
    // The breeze crosses the hill and nudges each petal it passes.
    if (Math.abs(petal.x - garden.gust) < 60 && Math.hypot(petal.x - pointer.x, petal.y - pointer.y) > 40) {
      petal.pushX -= 24 * seconds * (1 + Math.sin(petal.phase));
      if (petal.lift < 1) petal.rise = random(8, 22);
    }
    petal.rise -= 130 * seconds;
    petal.lift = Math.max(0, petal.lift + petal.rise * seconds);
    if (!petal.lift) petal.rise = 0;
    const x = petal.x + petal.pushX * seconds, y = petal.y + petal.pushY * seconds;
    if (x > 12 && x < garden.width - 12 && y < garden.height - 10 && y > garden.grassTop(x) && garden.free(x, y)) { petal.x = x; petal.y = y; }
    petal.turn += petal.pushX * seconds * 0.03;
    const slow = 0.06 ** seconds;
    petal.pushX *= slow;
    petal.pushY *= slow;
  };

  /** One leaf leaves the crown, sinks slowly and stays where it lands: near the viewer, or small on the grass further back. It is planned as a trip over the ground, plus its height above the ground. */
  const letGo = now => {
    const { tree, width, height, unit } = garden, foot = tree.top + tree.high * 0.9;
    const startX = random(tree.left + tree.wide * 0.1, Math.min(tree.right - tree.wide * 0.12, width + 20)), startY = tree.top + tree.high * random(0.16, 0.56);
    let x = 0, y = 0;
    for (let tries = 0; tries < 12; tries++) {
      x = startX - (0.08 + 0.92 * Math.random() ** 1.4) * (startX - 10);
      y = Math.random() < 0.4 ? random(garden.grassTop(x), Math.max(garden.grassTop(x), foot - height * 0.04)) : random(Math.max(garden.grassTop(x), foot - height * 0.12), height - 14);
      if (garden.free(x, y)) break;
    }
    const cell = FALLING[turn++ % FALLING.length], leaf = {
      cell, y: foot, start: now, time: Math.max(8500, ((startX - x) / (unit * random(0.6, 0.95) * windForce() ** 0.5)) * 1000), stay: random(16000, 26000),
      phase: random(0, 6.3), spin: random(0.4, 0.9) * (Math.random() < 0.5 ? -1 : 1),
    };
    leaf.draw = () => {
      const age = performance.now() - leaf.start, t = Math.min(age / leaf.time, 1), air = 1 - t;
      const sway = Math.sin(age / 1500 + leaf.phase) * air, size = (4 + 0.17 * unit) * air + sizeAt(y) * 0.8 * t, fade = Math.min(1, age / 500) * Math.min(1, Math.max(0, (leaf.time + leaf.stay - age) / 1400));
      const over = startX + (x - startX) * t + sway * unit * 0.35, high = (foot - startY) * (1 - t ** 1.45) + Math.abs(sway) * unit * 0.28;
      leaf.y = foot + (y - foot) * t;
      leaf.air = high;
      const dark = 0.36 * fade * Math.max(0, 1 - high / (unit * 1.2));
      if (dark > 0.02) shade(pen, over + 2, leaf.y + size * 0.16, size * 1.05, size * 0.5, dark);
      pen.globalAlpha = fade;
      // Tumbling: it shows its flat side and its edge in turn, and lies flat once it has landed.
      stamp(pen, cell, over, leaf.y - high, size, 0.6 + (Math.abs(Math.cos(age / 1000 + leaf.phase)) - 0.4) * 0.8 * air, leaf.phase + leaf.spin * (Math.min(age, leaf.time) / 1000) * (1 - t * 0.5));
      pen.globalAlpha = 1;
    };
    loose.push(leaf);
  };

  const find = (x, y, reach) => resting.reduce((best, petal) => {
    const gap = Math.hypot(petal.x - x, petal.y - petal.lift - y);
    return gap < sizeOf(petal) / 2 + reach && gap < (best?.gap ?? Infinity) ? { petal, gap } : best;
  }, null)?.petal;
  hero.addEventListener('click', event => {
    if (event.target.closest?.('a,button')) return;
    const box = hero.getBoundingClientRect(), petal = find(event.clientX - box.left, event.clientY - box.top, event.pointerType === 'mouse' ? 6 : 20);
    if (!petal || petal.hop) return;
    petal.hop = { from: { x: petal.x, y: petal.y }, to: spot(petal), start: performance.now(), time: random(1000, 1400), high: random(70, 130) };
  });

  const layer = {
    things: [],
    step(seconds, now) {
      for (const petal of resting) move(petal, seconds, now);
      loose = loose.filter(leaf => now < leaf.start + leaf.time + leaf.stay);
      if (garden.tree && now > nextLeaf) {
        letGo(now);
        const gusty = Math.abs(garden.gust - garden.tree.x) < garden.width * 0.3 ? 0.35 : 1; // The breeze shakes more of them loose.
        nextLeaf = now + (random(420, 1050) / windForce()) * gusty * (garden.width < 700 ? 1.6 : 1);
      }
      layer.things = [...resting, ...loose];
      root.classList.toggle('on-petal', !pointer.busy && Boolean(find(pointer.x, pointer.y, 6)));
    },
    /** A quick sweep of the mouse brushes petals along the grass. */
    sweep(moveX, moveY, pause, x, y) {
      if (pause <= 0 || pause >= 80 || Math.hypot(moveX, moveY) / pause <= 1.1) return;
      for (const petal of resting) {
        if (petal.hop || Math.hypot(petal.x - x, petal.y - y) > 80) continue;
        petal.pushX = Math.max(-190, Math.min(190, petal.pushX + moveX * 2));
        petal.pushY = Math.max(-90, Math.min(90, petal.pushY + moveY));
        if (!petal.lift) petal.rise = random(30, 70);
      }
    },
    resize(scale) {
      layGround(scale);
      const count = garden.width < 700 ? 15 : 32;
      if (resting.length !== count || Math.abs(garden.width - wide) > 1) {
        resting = [];
        for (let i = 0; i < count; i++) resting.push(make(i));
        loose = [];
        if (garden.tree && moving) for (let i = 0; i < count / 2; i++) letGo(performance.now() - random(0, 15000)); // Some are already on their way.
      } else for (const petal of resting) if (petal.y > garden.height - 10 || petal.y < garden.grassTop(petal.x) || !garden.free(petal.x, petal.y)) Object.assign(petal, spot(), { hop: null, lift: 0 });
      wide = garden.width;
      layer.things = [...resting, ...loose];
    },
  };
  return layer;
}
