import { $, motionAllowed } from './dom.js';

const PICTURE = 'assets/images/character/layers.webp';
const WIDTH = 784, HEIGHT = 904, UNIT = 0.8; // Canvas size, and canvas pixels per drawing unit.
// Where each layer sits in the picture (x, y, width, height), then where it belongs on the canvas (x, y).
// Layers named "edge..." are the white border of the sticker.
const LAYERS = {
  ears: [1022, 1284, 492, 94, 146, 401],
  body: [1152, 626, 328, 229, 228, 596],
  downL: [1760, 626, 104, 190, 200, 648],
  downR: [1868, 626, 104, 190, 480, 648],
  wave: [272, 626, 272, 280, 39, 463],
  thumb: [548, 626, 238, 267, 473, 477],
  heart: [928, 1112, 350, 151, 217, 650],
  face: [604, 0, 418, 435, 183, 196],
  laugh: [1656, 1284, 142, 67, 321, 529],
  smile: [0, 1428, 108, 29, 338, 536],
  eyeL: [1518, 1284, 65, 84, 270, 371],
  eyeR: [1587, 1284, 65, 84, 449, 371],
  shutL: [1802, 1284, 79, 38, 263, 392],
  shutR: [1885, 1284, 79, 38, 442, 392],
  brows: [112, 1428, 272, 28, 256, 317],
  glasses: [514, 1112, 410, 164, 187, 334],
  hair: [1026, 0, 570, 374, 106, 39],
  word0: [538, 1284, 480, 138, 152, 746],
  word1: [0, 1284, 534, 140, 125, 747],
  word2: [1282, 1112, 601, 143, 89, 745],
  edgeHead: [0, 0, 600, 622, 91, 24],
  edgeBody: [790, 626, 358, 259, 213, 581],
  edgeDownL: [1484, 626, 134, 220, 185, 633],
  edgeDownR: [1622, 626, 134, 220, 465, 633],
  edgeWave: [1600, 0, 302, 310, 24, 448],
  edgeThumb: [0, 626, 268, 297, 458, 462],
  edgeHeart: [0, 927, 380, 181, 202, 635],
  edgeWord0: [0, 1112, 510, 168, 137, 731],
  edgeWord1: [1019, 927, 564, 170, 110, 732],
  edgeWord2: [384, 927, 631, 173, 74, 730],
};
// The stickers, in the order they appear: arms, face, words, and the arm that moves with its turning point.
const STICKERS = [
  { arms: ['downR', 'wave'], face: ['laugh', 'eyeL', 'eyeR'], words: 'word0', moves: 'wave', around: [330, 815], swing: 0.13 },
  { arms: ['downL', 'thumb'], face: ['smile', 'eyeL', 'shutR'], words: 'word1', moves: 'thumb', around: [670, 815], swing: 0.07 },
  { arms: ['heart'], face: ['laugh', 'shutL', 'shutR'], words: 'word2', moves: 'heart', around: [500, 860], beat: 0.05 },
];
const POP = 480, ACT = 2600, REST = 5200; // Milliseconds: the pop on a change, one burst of movement, and the gap between bursts.
const at = ([x, y]) => [(x - 10) * UNIT, (y + 60) * UNIT]; // Drawing units to canvas pixels.
const NECK = at([500, 700]), EYES = at([500, 456]), FOOT = at([500, 960]);
const edgeOf = name => `edge${name[0].toUpperCase()}${name.slice(1)}`;
const clamp = value => Math.max(-1, Math.min(1, value));

/** The sticker character by the contact section: looks at the pointer, blinks and moves; a click or tap shows the next sticker. */
export function initCharacter() {
  const holder = $('.character');
  if (!holder || !motionAllowed()) return; // The still sticker is already there.
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
  if (!pen) return;
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.setAttribute('aria-hidden', 'true');
  const sheet = new Image(), look = { x: 0, y: 0 }, goal = { x: 0, y: 0 };
  let ready = false, frame = 0, last = 0, visible = false, greeted = false, current = 0, shownAt = 0, blinkAt = 0, pointerAt = -9999, glanceAt = 0;

  const put = (name, dx = 0, dy = 0) => {
    const [x, y, width, height, left, top] = LAYERS[name];
    pen.drawImage(sheet, x, y, width, height, left + dx, top + dy, width, height);
  };
  /** Nearer layers move further than distant ones, which makes a flat drawing seem to turn. */
  const deep = (name, depth) => put(name, look.x * depth, look.y * depth * 0.7);
  const around = ([x, y], action) => { pen.translate(x, y); action(); pen.translate(-x, -y); };
  const held = action => { pen.save(); action(); pen.restore(); };

  const draw = now => {
    const sticker = STICKERS[current], age = now - shownAt, beat = age % REST, strength = beat < ACT ? Math.sin((beat / ACT) * Math.PI) : 0;
    const shut = now >= blinkAt ? 1 - Math.abs((now - blinkAt) / 90 - 1) : 0, bob = Math.sin(now / 420) * 0.012;
    const arm = (name, layer) => held(() => {
      if (name === sticker.moves) around(at(sticker.around), () => {
        if (sticker.swing) pen.rotate(Math.sin(beat / 105) * sticker.swing * strength);
        else pen.scale(1 + Math.abs(Math.sin(beat / 230)) * sticker.beat * strength, 1 + Math.abs(Math.sin(beat / 230)) * sticker.beat * strength);
      });
      put(layer);
    });
    const head = action => held(() => {
      around(NECK, () => { pen.rotate(look.x * 0.05 + Math.sin(beat / 210) * 0.035 * strength); pen.scale(1 - bob * 0.6, 1 + bob); });
      action();
    });
    const words = Math.min(1, Math.max(0, (age - 160) / 300)), grow = words * (1 + 0.5 * Math.sin(words * Math.PI)); // The words pop in last.
    const text = layer => held(() => { around(at([500, 965]), () => pen.scale(grow, grow)); put(layer); });

    pen.clearRect(0, 0, WIDTH, HEIGHT);
    pen.save();
    if (age < POP) { // Squash and spring back, like a sticker being sent.
      const t = age / POP, spring = 1 - Math.cos(t * Math.PI * 2.5) * (1 - t) ** 2 * 0.3;
      around(FOOT, () => pen.scale(spring, Math.min(spring, 1.02)));
    }
    // First every white border, then the drawing, so the borders join into one outline.
    put('edgeBody');
    head(() => deep('edgeHead', 4));
    for (const name of sticker.arms) arm(name, edgeOf(name));
    if (grow) text(edgeOf(sticker.words));
    put('body');
    head(() => {
      deep('ears', -3);
      deep('face', 4);
      for (const name of sticker.face) {
        if (!name.startsWith('eye')) deep(name, 11);
        else held(() => {
          around(EYES, () => pen.scale(1, 1 - shut * 0.9));
          put(name, look.x * 19, look.y * 12);
        });
      }
      deep('brows', 10);
      deep('glasses', 12);
      deep('hair', 5);
    });
    for (const name of sticker.arms) arm(name, name);
    if (grow) text(sticker.words);
    pen.restore();
  };
  const tick = now => {
    frame = visible ? requestAnimationFrame(tick) : 0;
    if (now - last < 30) return; // About 30 drawings a second.
    const seconds = Math.min((now - last) / 1000, 0.06);
    last = now;
    if (now - pointerAt > 4000 && now > glanceAt) { // Nobody is pointing at anything: glance around now and then.
      const ahead = Math.random() < 0.6;
      goal.x = ahead ? 0 : Math.random() * 1.4 - 0.7;
      goal.y = ahead ? 0 : Math.random() - 0.5;
      glanceAt = now + 1800 + Math.random() * 2600;
    }
    const ease = 1 - 0.004 ** seconds;
    look.x += (goal.x - look.x) * ease;
    look.y += (goal.y - look.y) * ease;
    if (now > blinkAt + 180) blinkAt = now + 2200 + Math.random() * 3200;
    draw(now);
  };
  const run = () => {
    if (!ready || !visible || frame) return;
    if (!greeted) { greeted = true; shownAt = performance.now(); }
    frame = requestAnimationFrame(tick);
  };

  addEventListener('pointermove', event => {
    if (!visible || event.pointerType !== 'mouse') return;
    const box = canvas.getBoundingClientRect();
    goal.x = clamp((event.clientX - box.left - box.width * 0.5) / (innerWidth * 0.35));
    goal.y = clamp((event.clientY - box.top - box.height * 0.45) / (innerHeight * 0.45));
    pointerAt = performance.now();
  }, { passive: true });
  holder.addEventListener('click', () => {
    if (!ready || performance.now() - shownAt < POP) return;
    current = (current + 1) % STICKERS.length;
    shownAt = performance.now();
  });

  // Fetch the layers only when the visitor is getting close.
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    sheet.src = PICTURE;
    sheet.decode().then(() => {
      ready = true;
      draw(performance.now());
      holder.append(canvas);
      holder.classList.add('is-live');
      run();
    }).catch(() => { /* The still sticker stays. */ });
  }, { rootMargin: '900px 0px' });
  near.observe(holder);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }, { threshold: 0.25 }).observe(holder);
}
