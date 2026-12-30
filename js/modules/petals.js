import { $, $$, motionAllowed } from './dom.js';
import { wind } from './meadow.js';

const CELL = 128; // petals.webp is one row of 128px cells: 0-3 petals, 4-5 blossoms, 6-9 leaves, 10-11 grass.
const KINDS = [6, 0, 4, 7, 2, 8, 1, 9, 5, 3];
const random = (min, max) => min + Math.random() * (max - min);

/** Fallen petals and leaves resting on the hills. A breeze stirs them; click or tap one and it hops elsewhere on the grass. */
export function initPetals() {
  const canvas = $('.petals'), hero = canvas?.closest('.hero'), pen = canvas?.getContext('2d'), hills = hero && $('.scene img', hero);
  if (!pen || !hills) return;
  const ground = canvas.cloneNode(); // The still layer: small petals.
  canvas.before(ground);
  const root = document.documentElement, moving = motionAllowed(), sprites = new Image(), pointer = { x: -999, y: -999, time: 0 };
  let width = 0, height = 0, petals = [], tufts = [], ridge = [], avoid = [], canopy = null, frame = 0, last = 0, visible = true, gust = -400, nextGust = 0;

  /** Read the top edge of the grass from the hills picture, which is transparent above it. */
  const readRidge = box => {
    const area = hills.getBoundingClientRect(), map = document.createElement('canvas'), ink = map.getContext('2d', { willReadFrequently: true });
    const wide = 160, high = 120, fit = Math.max(area.width / hills.naturalWidth, area.height / hills.naturalHeight);
    map.width = wide;
    map.height = high;
    ink.scale(wide / area.width, high / area.height);
    // Same placement as the CSS: object-fit cover, centred, aligned to the top.
    ink.drawImage(hills, (area.width - hills.naturalWidth * fit) / 2, 0, hills.naturalWidth * fit, hills.naturalHeight * fit);
    const data = ink.getImageData(0, 0, wide, high).data;
    ridge = Array.from({ length: wide }, (_, x) => {
      let y = 0;
      while (y < high - 1 && data[(y * wide + x) * 4 + 3] < 200) y++;
      return area.top - box.top + (y / high) * area.height;
    });
  };
  const grassTop = x => ridge[Math.max(0, Math.min(ridge.length - 1, Math.floor((x / width) * ridge.length)))] + 16;
  const free = (x, y) => avoid.every(area => x < area.left || x > area.right || y < area.top || y > area.bottom);

  // Repeatable numbers, so the ground looks the same after every resize.
  const seeded = seed => () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const stamp = (ink, cell, x, y, size, squash, turn) => {
    ink.save();
    ink.translate(x, y);
    ink.scale(1, squash);
    ink.rotate(turn);
    ink.drawImage(sprites, cell * CELL, 0, CELL, CELL, -size / 2, -size / 2, size, size);
    ink.restore();
  };
  /** Places the grass tufts, and draws a scatter of small fallen petals once behind everything that moves. */
  const layGround = scale => {
    const next = seeded(77), small = width < 700, things = [];
    ground.width = canvas.width;
    ground.height = canvas.height;
    const ink = ground.getContext('2d'), tree = canopy ? (canopy.left + canopy.right) / 2 : width * 0.8;
    ink.scale(scale, scale);
    for (let i = 0; i < (small ? 330 : 900); i++) {
      const x = next() * width, top = grassTop(x) - 14, y = top + next() ** 0.8 * (height - top), near = (y - height * 0.2) / (height * 0.8);
      const tuft = i % 6 === 0;
      // Petals gather towards the tree and the foreground.
      if (!tuft && next() > 0.25 + 0.5 * near + 0.45 * Math.max(0, 1 - Math.abs(x - tree) / (width * 0.4))) continue;
      things.push({ x, y, near: Math.max(0, near), tuft, cell: tuft ? 10 + Math.floor(next() * 2) : KINDS[Math.floor(next() * KINDS.length)], turn: next() * 6.3, mix: next() });
    }
    things.sort((a, b) => a.y - b.y);
    tufts = [];
    for (const { x, y, near, tuft, cell, turn, mix } of things) {
      const size = tuft ? (16 + 46 * near) * (0.7 + mix * 0.6) : (4 + 11 * near) * (0.8 + mix * 0.6);
      const text = free(x, y) ? 1 : 0.35;
      ink.globalAlpha = 0.85 * text;
      if (tuft) tufts.push({ x, y, size, cell, alpha: 0.62 * text, bend: (mix - 0.5) * 0.2 });
      else {
        ink.fillStyle = '#0c1a0855';
        ink.beginPath();
        ink.ellipse(x + 1, y + size * 0.14, size * 0.44, size * 0.2, 0, 0, 6.3);
        ink.fill();
        stamp(ink, cell, x, y, size, 0.55, turn);
      }
    }
  };

  /** A spot on open grass, away from the text, optionally far from where the petal is now. */
  const spot = from => {
    let x = 0, y = 0;
    for (let tries = 0; tries < 60; tries++) {
      x = random(16, width - 16);
      y = random(grassTop(x), height - 14);
      const far = !from || Math.hypot(x - from.x, y - from.y) > Math.min(width, height) * 0.3;
      const crowded = petals.some(other => other !== from && Math.hypot(other.x - x, other.y - y) < 26);
      if (far && !crowded && free(x, y)) break;
    }
    return { x, y };
  };
  const make = i => ({ ...spot(), kind: KINDS[i % KINDS.length], scale: random(0.8, 1.2), turn: random(0, 6.3), phase: random(0, 6.3), pushX: 0, pushY: 0, lift: 0, rise: 0, hop: null });
  // Nearer the bottom of the picture is nearer the viewer, so petals there are larger.
  const sizeOf = petal => petal.scale * (width < 700 ? 0.85 : 1) * (17 + 31 * Math.max(0, Math.min(1, (petal.y - height * 0.3) / (height * 0.7))));

  const step = (petal, seconds, now) => {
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
    if (Math.abs(petal.x - gust) < 60 && Math.hypot(petal.x - pointer.x, petal.y - pointer.y) > 40) {
      petal.pushX += 70 * seconds * (1 + Math.sin(petal.phase));
      if (petal.lift < 1) petal.rise = random(24, 60);
    }
    petal.rise -= 130 * seconds;
    petal.lift = Math.max(0, petal.lift + petal.rise * seconds);
    if (!petal.lift) petal.rise = 0;
    const x = petal.x + petal.pushX * seconds, y = petal.y + petal.pushY * seconds;
    if (x > 12 && x < width - 12 && y < height - 10 && y > grassTop(x) && free(x, y)) { petal.x = x; petal.y = y; }
    petal.turn += petal.pushX * seconds * 0.03;
    const slow = 0.06 ** seconds;
    petal.pushX *= slow;
    petal.pushY *= slow;
  };
  const draw = (petal, now) => {
    const size = sizeOf(petal), air = Math.min(petal.lift / 40, 1), rock = moving ? Math.sin(now / 900 + petal.phase) * 0.07 : 0;
    pen.globalAlpha = 0.3 * (1 - air * 0.7);
    pen.fillStyle = '#0c1a08';
    pen.beginPath();
    pen.ellipse(petal.x + 2, petal.y + size * 0.16, size * 0.42, size * 0.2, 0, 0, 6.3);
    pen.fill();
    pen.globalAlpha = 1;
    stamp(pen, petal.kind, petal.x, petal.y - petal.lift, size, 0.62 + 0.38 * air, petal.turn + rock); // Flat on the ground, upright in the air.
  };
  const paint = now => {
    pen.clearRect(0, 0, width, height);
    for (const { x, y, size, cell, alpha, bend } of tufts) { // Rooted at the bottom, leaning with the wind; the breeze adds a push as it passes.
      const lean = bend + (moving ? wind(x + y, now / 1000) * 0.9 + 0.35 * Math.exp(-(((x - gust) / 130) ** 2)) : 0.1);
      pen.save();
      pen.globalAlpha = alpha;
      pen.transform(1, 0, -lean, 1, x, y);
      pen.drawImage(sprites, cell * CELL, 0, CELL, CELL, -size / 2, -size * 0.95, size, size);
      pen.restore();
    }
    for (const petal of petals) draw(petal, now);
  };
  const tick = now => {
    frame = visible ? requestAnimationFrame(tick) : 0;
    if (now - last < 30) return; // About 30 drawings a second is plenty for this and saves power.
    const seconds = Math.min((now - last) / 1000, 0.06);
    last = now;
    if (now > nextGust) { gust = -60; nextGust = now + random(6500, 10000); }
    gust += seconds * width * 0.4;
    for (const petal of petals) step(petal, seconds, now);
    paint(now);
    aim();
  };
  const run = () => {
    if (!moving || frame || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const box = hero.getBoundingClientRect(), scale = Math.min(devicePixelRatio || 1, 1.5);
    const around = (selector, gap) => {
      const area = $(selector)?.getBoundingClientRect();
      return area?.width ? { left: area.left - gap, right: area.right + gap, top: area.top - box.top - gap, bottom: area.bottom - box.top + gap } : null;
    };
    const wasWide = width;
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    avoid = ['.hero-title', '.hero-roleline', '.hero-lede', '.hero-actions'].map(name => around(name, 14)).filter(Boolean);
    canopy = around('.hero-tree', 0);
    if (canopy) avoid.push({ ...canopy, left: canopy.left + (canopy.right - canopy.left) * 0.12, bottom: canopy.top + (canopy.bottom - canopy.top) * 0.86 });
    readRidge(box);
    layGround(scale);
    const count = width < 700 ? 13 : 32;
    if (petals.length !== count || Math.abs(width - wasWide) > 1) {
      petals = [];
      for (let i = 0; i < count; i++) petals.push(make(i));
    } else for (const petal of petals) if (petal.y > height - 10 || petal.y < grassTop(petal.x)) Object.assign(petal, spot(), { hop: null, lift: 0 });
    paint(performance.now());
  };

  const find = (x, y, reach) => petals.reduce((best, petal) => {
    const gap = Math.hypot(petal.x - x, petal.y - petal.lift - y);
    return gap < sizeOf(petal) / 2 + reach && gap < (best?.gap ?? Infinity) ? { petal, gap } : best;
  }, null)?.petal;
  const local = event => {
    const box = hero.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const busy = target => Boolean(target.closest?.('a,button'));
  const aim = () => root.classList.toggle('on-petal', !pointer.busy && Boolean(find(pointer.x, pointer.y, 6)));

  hero.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const [x, y] = local(event), pause = event.timeStamp - pointer.time;
    // A quick sweep of the mouse brushes petals along the grass.
    if (moving && pause > 0 && pause < 80 && Math.hypot(x - pointer.x, y - pointer.y) / pause > 1.1) for (const petal of petals) {
      if (petal.hop || Math.hypot(petal.x - x, petal.y - y) > 80) continue;
      petal.pushX = Math.max(-190, Math.min(190, petal.pushX + (x - pointer.x) * 2));
      petal.pushY = Math.max(-90, Math.min(90, petal.pushY + (y - pointer.y)));
      if (!petal.lift) petal.rise = random(30, 70);
    }
    Object.assign(pointer, { x, y, time: event.timeStamp, busy: busy(event.target) });
    if (!moving) aim();
  }, { passive: true });
  hero.addEventListener('pointerleave', () => {
    pointer.x = pointer.y = -999;
    root.classList.remove('on-petal');
  });
  hero.addEventListener('click', event => {
    if (busy(event.target)) return;
    const [x, y] = local(event), petal = find(x, y, event.pointerType === 'mouse' ? 6 : 20);
    if (!petal || petal.hop) return;
    const to = spot(petal);
    if (moving) petal.hop = { from: { x: petal.x, y: petal.y }, to, start: performance.now(), time: random(1000, 1400), high: random(70, 130) };
    else {
      Object.assign(petal, to);
      paint(0);
    }
  });

  sprites.src = 'assets/images/nature/petals.webp';
  Promise.all([sprites.decode(), hills.decode(), document.fonts.ready]).then(() => {
    nextGust = performance.now() + 2500;
    new ResizeObserver(resize).observe(hero);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) run();
      else root.classList.remove('on-petal');
    }).observe(hero);
  }).catch(() => { /* Decoration only: without the pictures the scene simply has no petals. */ });
}

/** Branches sway only while they are on screen, which keeps slower computers smooth. */
export function initBoughs() {
  const observer = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) target.classList.toggle('is-near', isIntersecting);
  });
  for (const bough of $$('.bough')) observer.observe(bough);
}
