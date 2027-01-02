import { $, $$, motionAllowed, random } from './dom.js';
import { wind } from './wind.js';
import { addTree } from './tree.js';
import { addPetals } from './petals.js';
import { addCamp } from './camp.js';
import { addRest } from './rest.js';
import { addBird } from './bird.js';
import { skyLight, onSkyChange } from './sky.js';

const CELL = 128; // petals.webp is one row of 128px cells: 0-3 petals, 4-5 blossoms, 6-9 leaves, 10-11 grass.

/**
 * The opening scene: one canvas over the hills. The parts below each add a layer, and whatever stands on the grass is
 * drawn from back to front, so what is nearer hides what is behind it. A layer may have `things` ({ y, draw(now) }),
 * `step(seconds, now)`, `resize()` and `over(now)`, which is drawn last.
 */
export function initGarden() {
  const canvas = $('.garden'), hero = canvas?.closest('.hero'), pen = canvas?.getContext('2d'), hills = hero && $('.hills', hero);
  if (!pen || !hills) return;
  const sprites = new Image(), land = new Image(), layers = [];
  let sheet = sprites; // The sprites in the colour of the light.
  let ridge = [], text = [], tufts = [], frame = 0, last = 0, seen = 0, strain = 0, pace = 15, scale = 1, visible = true, stale = false, nextGust = 0;

  const garden = {
    hero, canvas, pen, moving: motionAllowed(), narrow: false, width: 0, height: 0,
    unit: 60, // The measure of the scene in pixels, the same as --u in nature.css.
    camp: null, rest: null, tree: null, // Where they are: left, top, wide, high, and x, y of the middle. The campsite is there only at night, the place to rest by day.
    gust: -400, // How far across the breeze is.
    pointer: { x: -999, y: -999, time: 0, busy: false },
    /** Top edge of the grass at this x. */
    grassTop: x => ridge[Math.max(0, Math.min(ridge.length - 1, Math.floor((x / garden.width) * ridge.length)))] + 16,
    /** Open grass, clear of the words, the buttons, the tree and the campsite. */
    free: (x, y) => text.every(area => x < area.left || x > area.right || y < area.top || y > area.bottom),
    /** Adds a tuft of grass. Layers may call it from `resize`. */
    plant: (x, y, size, { cell = 10 + (tufts.length % 2), alpha = 0.62, bend = 0 } = {}) => tufts.push({ x, y, size, cell, alpha, bend }),
    /** Draws one cell of petals.webp, turned and then squashed. (Setting the transform is much cheaper than save and restore.) */
    stamp: (ink, cell, x, y, size, squash, turn) => {
      const cos = Math.cos(turn) * scale, sin = Math.sin(turn) * scale;
      ink.setTransform(cos, sin * squash, -sin, cos * squash, x * scale, y * scale);
      ink.drawImage(sheet, cell * CELL, 0, CELL, CELL, -size / 2, -size / 2, size, size);
      ink.setTransform(scale, 0, 0, scale, 0, 0);
    },
    /** Draws a soft shadow on the grass. */
    shade: (ink, x, y, wide, high, strength) => {
      ink.globalAlpha = strength;
      ink.drawImage(shadow, x - wide / 2, y - high / 2, wide, high);
      ink.globalAlpha = 1;
    },
  };

  const shadow = document.createElement('canvas');
  shadow.width = 64;
  shadow.height = 32;
  const soot = shadow.getContext('2d'), fade = soot.createRadialGradient(32, 32, 4, 32, 32, 32);
  fade.addColorStop(0, '#0c1a08');
  fade.addColorStop(0.5, '#0c1a08d9');
  fade.addColorStop(1, '#0c1a0800');
  soot.scale(1, 0.5);
  soot.fillStyle = fade;
  soot.fillRect(0, 0, 64, 64);

  /** Read the top edge of the grass from the picture of the hills, which is transparent above it. */
  const readRidge = box => {
    const area = hills.getBoundingClientRect(), map = document.createElement('canvas'), ink = map.getContext('2d', { willReadFrequently: true });
    const wide = 160, high = 120, fit = Math.max(area.width / land.naturalWidth, area.height / land.naturalHeight), across = parseFloat(getComputedStyle(hills).backgroundPositionX) / 100;
    map.width = wide;
    map.height = high;
    ink.scale(wide / area.width, high / area.height);
    // Same placement as the CSS: cover, aligned to the top.
    ink.drawImage(land, (area.width - land.naturalWidth * fit) * across, 0, land.naturalWidth * fit, land.naturalHeight * fit);
    const data = ink.getImageData(0, 0, wide, high).data;
    ridge = Array.from({ length: wide }, (_, x) => {
      let y = 0;
      while (y < high - 1 && data[(y * wide + x) * 4 + 3] < 200) y++;
      return area.top - box.top + (y / high) * area.height;
    });
  };
  const place = (selector, box) => {
    const area = $(selector, hero)?.getBoundingClientRect();
    if (!area?.width) return null;
    const left = area.left - box.left, top = area.top - box.top;
    return { left, top, right: left + area.width, bottom: top + area.height, wide: area.width, high: area.height, x: left + area.width / 2, y: top + area.height / 2 };
  };
  const grow = (area, gap) => ({ left: area.left - gap, right: area.right + gap, top: area.top - gap, bottom: area.bottom + gap });

  /** Petals, leaves and grass in the light of this hour. */
  const tint = () => {
    const light = skyLight();
    if (light.every(part => part === 1)) { sheet = sprites; return; }
    sheet = document.createElement('canvas');
    sheet.width = sprites.naturalWidth;
    sheet.height = sprites.naturalHeight;
    const ink = sheet.getContext('2d');
    ink.drawImage(sprites, 0, 0);
    ink.globalCompositeOperation = 'multiply';
    ink.fillStyle = `rgb(${light.map(part => Math.round(part * 255)).join()})`;
    ink.fillRect(0, 0, sheet.width, sheet.height);
    ink.globalCompositeOperation = 'destination-in'; // Only where there was a petal.
    ink.drawImage(sprites, 0, 0);
  };
  const upright = () => {
    pen.globalAlpha = 1;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
  };
  const paint = now => {
    pen.clearRect(0, 0, garden.width, garden.height);
    const things = layers.flatMap(layer => layer.things ?? []).sort((a, b) => a.y - b.y), seconds = now / 1000;
    let next = 0;
    for (const { x, y, size, cell, alpha, bend } of tufts) { // Rooted at the bottom, leaning with the wind; the breeze adds a push as it passes.
      if (next < things.length && things[next].y < y) {
        upright();
        while (next < things.length && things[next].y < y) things[next++].draw(now);
      }
      const lean = bend + (garden.moving ? wind(x + y, seconds) * 0.9 - 0.35 * Math.exp(-(((x - garden.gust) / 130) ** 2)) : -0.1);
      pen.globalAlpha = alpha;
      pen.setTransform(scale, 0, -lean * scale, scale, x * scale, y * scale);
      pen.drawImage(sheet, cell * CELL, 0, CELL, CELL, -size / 2, -size * 0.95, size, size);
    }
    upright();
    while (next < things.length) things[next++].draw(now);
    for (const layer of layers) layer.over?.(now);
  };
  const tick = now => {
    frame = visible ? requestAnimationFrame(tick) : 0;
    const gap = now - seen;
    seen = now;
    if (now - last < pace) return;
    const seconds = Math.min((now - last) / 1000, 0.06), begun = performance.now();
    last = now;
    if (now > nextGust) {
      garden.gust = garden.width + 60;
      nextGust = now + random(6500, 10000);
    }
    garden.gust -= seconds * garden.width * 0.4;
    for (const layer of layers) layer.step?.(seconds, now);
    paint(now);
    // A device that cannot keep up draws half as often from here on.
    strain += (((gap > 25 && gap < 250) || performance.now() - begun > 6 ? 1 : 0) - strain) * 0.02;
    if (strain > 0.5) pace = 30;
  };
  const run = () => {
    if (!garden.moving || frame || !visible) return;
    last = seen = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const box = hero.getBoundingClientRect();
    scale = Math.min(devicePixelRatio || 1, 1.5);
    garden.width = box.width;
    garden.height = box.height;
    garden.narrow = box.width <= 900;
    canvas.width = Math.round(box.width * scale);
    canvas.height = Math.round(box.height * scale);
    upright();
    garden.camp = place('.hero-camp', box);
    garden.rest = place('.hero-rest', box);
    garden.tree = place('.hero-tree', box);
    garden.unit = garden.narrow ? Math.min(box.width * 0.123, 70) : Math.min(box.width * 0.0586, innerHeight * 0.104);
    text = ['.hero-title', '.hero-roleline', '.hero-lede', '.hero-actions'].map(name => place(name, box)).filter(Boolean).map(area => grow(area, 14));
    // The controls that stay on the screen, as they sit over the scene when the page is at the top.
    for (const control of $$('.quick-dock,.music-toggle')) text.push(grow(control.getBoundingClientRect(), 8));
    if (garden.tree) text.push({ left: garden.tree.left + garden.tree.wide * 0.12, right: garden.tree.right, top: garden.tree.top, bottom: garden.tree.top + garden.tree.high * 0.86 });
    if (garden.camp) text.push({ left: garden.camp.left + garden.camp.wide * 0.02, right: garden.camp.left + garden.camp.wide * 0.89, top: garden.camp.top + garden.camp.high * 0.1, bottom: garden.camp.top + garden.camp.high * 0.88 });
    if (garden.rest) text.push({ left: garden.rest.left, right: garden.rest.right, top: garden.rest.top - garden.rest.high * 0.05, bottom: garden.rest.top + garden.rest.high * 1.35 });
    readRidge(box);
    // The low sun stands just above the hills, and above the headline.
    const sun = $('.orb', hero), title = place('.hero-title', box);
    if (sun && title) hero.style.setProperty('--horizon', `${Math.round(Math.min(garden.grassTop(sun.offsetLeft) - 16, title.top))}px`);
    tufts = [];
    for (const layer of layers) layer.resize?.(scale);
    tufts.sort((a, b) => a.y - b.y);
    paint(performance.now());
  };

  garden.refresh = resize; // For layers whose pictures arrive later.

  hero.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const box = hero.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top, { pointer } = garden;
    for (const layer of layers) layer.sweep?.(x - pointer.x, y - pointer.y, event.timeStamp - pointer.time, x, y);
    Object.assign(pointer, { x, y, time: event.timeStamp, busy: Boolean(event.target.closest?.('a,button')) });
  }, { passive: true });
  const forget = () => {
    garden.pointer.x = garden.pointer.y = -999;
    document.documentElement.classList.remove('on-petal');
  };
  hero.addEventListener('pointerleave', forget);

  sprites.src = 'assets/images/nature/petals.webp';
  land.src = getComputedStyle(hills).backgroundImage.match(/url\("(.+?)"\)/)?.[1] ?? '';
  Promise.all([sprites.decode(), land.decode(), document.fonts.ready]).then(() => {
    // Each part starts on its own, so a fault in one leaves the others running.
    for (const add of [addTree, addPetals, addCamp, addRest, addBird]) {
      try { layers.push(add(garden)); } catch (error) { console.error(`${add.name} failed`, error); }
    }
    tint();
    const relight = () => {
      stale = !visible; // Out of sight: wait until someone looks, so the page does not stop for it now.
      if (stale) return;
      tint();
      resize();
    };
    onSkyChange(relight);
    nextGust = performance.now() + 2500;
    new ResizeObserver(resize).observe(hero);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && stale) relight();
      if (visible) run();
      else document.documentElement.classList.remove('on-petal');
    }).observe(hero);
  }).catch(() => { /* Decoration only: without the pictures the scene simply stays still. */ });
}
