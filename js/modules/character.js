import { $, motionAllowed } from './dom.js';
import { wind } from './meadow.js';

const PICTURE = 'assets/images/character/layers.webp';
const WIDTH = 945, HEIGHT = 1008, UNIT = 0.9; // Canvas size, and canvas pixels per drawing unit.
// Where each layer sits in the picture (x, y, width, height), then where it belongs on the canvas (x, y).
const LAYERS = {
  arm: [654, 0, 228, 518, 84, 440],
  back: [0, 554, 344, 285, 419, 105],
  body: [0, 0, 650, 550, 265, 448],
  ears: [348, 554, 327, 105, 427, 279],
  face: [886, 0, 281, 313, 450, 195],
  mouth: [159, 843, 76, 31, 552, 404],
  laugh: [1185, 554, 81, 44, 550, 400],
  white: [1270, 554, 188, 44, 496, 256],
  iris: [0, 843, 155, 44, 513, 256],
  lash: [992, 554, 189, 58, 496, 245],
  shut: [440, 843, 193, 16, 494, 273],
  brows: [239, 843, 197, 19, 492, 221],
  glasses: [679, 554, 309, 91, 436, 237],
  hair: [1171, 0, 417, 301, 387, 18],
};
const at = (x, y) => [(x + 250) * UNIT, y * UNIT]; // Drawing units to canvas pixels.
const NECK = at(406, 560), ELBOW = at(20, 1000), EYES = at(406, 312), CROWN = at(406, 60);
const WAVE = 2900;
const clamp = value => Math.max(-1, Math.min(1, value));
const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };

/** The anime character by the contact section: follows the pointer, blinks, and waves on arrival and when clicked. */
export function initCharacter() {
  const holder = $('.character');
  if (!holder || !motionAllowed()) return; // The still picture is already there.
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), eyes = document.createElement('canvas'), ink = eyes.getContext('2d');
  if (!pen || !ink) return;
  canvas.width = eyes.width = WIDTH;
  canvas.height = eyes.height = HEIGHT;
  canvas.setAttribute('aria-hidden', 'true');
  const sheet = new Image(), look = { x: 0, y: 0 }, goal = { x: 0, y: 0 };
  let ready = false, frame = 0, last = 0, visible = false, waveStart = -WAVE, greeted = false, blinkAt = 0, pointerAt = -9999, glanceAt = 0;

  const put = (name, dx = 0, dy = 0, to = pen) => {
    const [x, y, width, height, left, top] = LAYERS[name];
    to.drawImage(sheet, x, y, width, height, left + dx, top + dy, width, height);
  };
  /** Nearer layers move further than distant ones, which makes a flat drawing seem to turn. */
  const deep = (name, depth) => put(name, look.x * depth, look.y * depth * 0.7);
  const turn = ([x, y], angle) => { pen.translate(x, y); pen.rotate(angle); pen.translate(-x, -y); };
  const stretch = ([x, y], tall) => { pen.translate(x, y); pen.scale(1, tall); pen.translate(-x, -y); };

  const drawEyes = shut => {
    pen.save();
    if (shut > 0.7) {
      stretch(EYES, -0.8); // A blink curves down; the laughing eyes further below curve up.
      deep('shut', 12);
    } else {
      ink.clearRect(0, 0, WIDTH, HEIGHT);
      put('white', 0, 0, ink);
      ink.globalCompositeOperation = 'source-atop'; // The iris shows only inside the white of the eye.
      put('iris', look.x * 8, look.y * 5, ink);
      ink.globalCompositeOperation = 'source-over';
      put('lash', 0, 0, ink);
      stretch(EYES, 1 - shut);
      pen.drawImage(eyes, look.x * 12, look.y * 8);
    }
    pen.restore();
  };
  const draw = now => {
    const time = now - waveStart, waving = time >= 0 && time < WAVE, happy = time > 260 && time < WAVE - 500;
    const breath = Math.sin(now / 1100), raised = waving ? Math.min(smooth(time / 420), smooth((WAVE - time) / 420)) : 0;
    pen.clearRect(0, 0, WIDTH, HEIGHT);
    if (raised) { // The arm comes up out of the grass, then swings from the elbow.
      pen.save();
      pen.translate(0, (1 - raised) * HEIGHT * 0.6);
      turn(ELBOW, Math.sin(time / 135) * 0.13 * raised);
      put('arm');
      pen.restore();
    }
    pen.save();
    turn(NECK, look.x * 0.035 + (happy ? Math.sin(time / 270) * 0.025 : 0));
    pen.translate(0, breath * 1.6);
    deep('back', -7);
    pen.restore();
    put('body', 0, breath * 1.2 + 1.2);
    pen.save();
    turn(NECK, look.x * 0.035 + (happy ? Math.sin(time / 270) * 0.025 : 0));
    pen.translate(0, breath * 1.6);
    deep('ears', -4);
    deep('face', 5);
    deep(happy ? 'laugh' : 'mouth', 11);
    if (happy) deep('shut', 12);
    else drawEyes(now >= blinkAt ? 1 - Math.abs((now - blinkAt) / 90 - 1) : 0);
    deep('brows', 11);
    deep('glasses', 14);
    // The tips of the hair move with the same wind as the grass.
    pen.transform(1, 0, wind(0, now / 1000) * 0.035, 1, -wind(0, now / 1000) * 0.035 * CROWN[1], 0);
    deep('hair', 7);
    pen.restore();
  };
  const tick = now => {
    frame = visible ? requestAnimationFrame(tick) : 0;
    if (now - last < 30) return; // About 30 drawings a second.
    const seconds = Math.min((now - last) / 1000, 0.06);
    last = now;
    if (now - pointerAt > 4000 && now > glanceAt) { // Nobody is pointing at anything: glance around now and then.
      const ahead = Math.random() < 0.55;
      goal.x = ahead ? 0 : Math.random() * 1.4 - 0.7;
      goal.y = ahead ? 0 : Math.random() - 0.5;
      glanceAt = now + 1800 + Math.random() * 2600;
    }
    const ease = 1 - 0.006 ** seconds;
    look.x += (goal.x - look.x) * ease;
    look.y += (goal.y - look.y) * ease;
    if (now > blinkAt + 180) blinkAt = now + 2200 + Math.random() * 3200;
    draw(now);
  };
  const run = () => {
    if (!ready || !visible || frame) return;
    if (!greeted) { greeted = true; waveStart = performance.now() + 500; }
    frame = requestAnimationFrame(tick);
  };

  addEventListener('pointermove', event => {
    if (!visible || event.pointerType !== 'mouse') return;
    const box = canvas.getBoundingClientRect();
    goal.x = clamp((event.clientX - box.left - box.width * 0.62) / (innerWidth * 0.4));
    goal.y = clamp((event.clientY - box.top - box.height * 0.28) / (innerHeight * 0.5));
    pointerAt = performance.now();
  }, { passive: true });
  holder.addEventListener('click', () => { if (performance.now() - waveStart > WAVE) waveStart = performance.now(); });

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
    }).catch(() => { /* The still picture stays. */ });
  }, { rootMargin: '900px 0px' });
  near.observe(holder);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }, { threshold: 0.25 }).observe(holder);
}
