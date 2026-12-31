import { $, motionAllowed, random } from './dom.js';
import { createHead } from './character-head.js';
import { initGreeting } from './greeting.js';

const FOLDER = 'assets/images/character/';
const TURN = [0.27, 0.15], GAZE = [9, 5]; // Furthest head turn in radians and pupil movement in pixels: sideways, up and down.
const CLOSE = 70, HOLD = 40, OPEN = 130, HELLO = 1500; // Milliseconds.
const clamp = (value, low = -1, high = 1) => Math.max(low, Math.min(high, value));

/** The small portrait beside "Let’s connect": a cartoon head that looks at the pointer and blinks now and then. Clicked or tapped, it shines and says hi (greeting.js). */
export function initCharacter() {
  const holder = $('.character');
  if (!holder) return;
  if (!motionAllowed()) { initGreeting(holder); return; } // The still picture is already there.
  const view = document.createElement('canvas'), pen = view.getContext('2d'), face = new Image(), eyes = new Image(), look = { x: 0, y: 0 }, goal = { x: 0, y: 0 }, eye = { x: 0, y: 0 };
  let head = null, frame = 0, last = 0, visible = false, blinkAt = 0, pointerAt = -9999, glanceAt = 0, helloAt = -9999;

  /** How closed the eyes are, 0 to 1. */
  const lid = now => {
    const t = now - blinkAt;
    return clamp(Math.min(t / CLOSE, 1 - (t - CLOSE - HOLD) / OPEN), 0, 1);
  };
  const draw = now => {
    const happy = clamp(1 - (now - helloAt) / HELLO, 0, 1), blink = lid(now), breath = Math.sin(now / 900);
    const alive = head.draw({
      turnX: look.x * TURN[0], turnY: -look.y * TURN[1] + 0.012 * breath,
      gazeX: eye.x * GAZE[0], gazeY: eye.y * GAZE[1],
      shutLeft: blink, shutRight: blink,
      tilt: look.x * 0.035 + Math.sin(now / 1300) * 0.014 + Math.sin(now / 150) * 0.045 * happy,
    });
    // The head is drawn large and shown small, so its lines stay smooth.
    pen.clearRect(0, 0, view.width, view.height);
    if (alive) pen.drawImage(head.canvas, 0, 0, view.width, view.height);
    view.style.translate = `0 ${(-Math.abs(Math.sin(now / 120)) * 3 * happy).toFixed(2)}%`;
    if (!alive) { // The graphics card dropped the picture: back to the still one.
      view.remove();
      holder.classList.remove('is-live');
      head = null;
    }
  };
  const tick = now => {
    frame = visible && head ? requestAnimationFrame(tick) : 0;
    if (!head || now - last < 15) return; // At most about 60 drawings a second.
    const seconds = Math.min((now - last) / 1000, 0.06);
    last = now;
    if (now - pointerAt > 4000 && now > glanceAt) { // Nobody is pointing at anything: glance around now and then.
      const ahead = Math.random() < 0.6;
      goal.x = ahead ? 0 : random(-0.7, 0.7);
      goal.y = ahead ? 0 : random(-0.5, 0.5);
      glanceAt = now + random(1800, 4400);
    }
    const slow = 1 - 0.004 ** seconds, quick = 1 - 0.00001 ** seconds; // Eyes arrive before the head does.
    look.x += (goal.x - look.x) * slow;
    look.y += (goal.y - look.y) * slow;
    eye.x += (goal.x - eye.x) * quick;
    eye.y += (goal.y - eye.y) * quick;
    if (now > blinkAt + CLOSE + HOLD + OPEN) blinkAt = now + (Math.random() < 0.15 ? 120 : random(2200, 5400)); // Sometimes twice in a row.
    draw(now);
  };
  const run = () => {
    if (head && visible && !frame) frame = requestAnimationFrame(tick);
  };
  const watch = event => {
    if (!visible || !head) return;
    const box = holder.getBoundingClientRect();
    goal.x = clamp((event.clientX - box.left - box.width / 2) / (box.width * 0.9));
    goal.y = clamp((event.clientY - box.top - box.height / 2) / (box.height * 0.6));
    pointerAt = performance.now();
  };

  addEventListener('pointermove', watch, { passive: true });
  addEventListener('pointerdown', watch, { passive: true });
  initGreeting(holder, () => {
    helloAt = performance.now();
    blinkAt = helloAt + random(3200, 5400); // The eyes stay open while it shines.
    goal.x = goal.y = 0; // Looks straight at the visitor.
  });

  new ResizeObserver(() => {
    const scale = Math.min(devicePixelRatio || 1, 3);
    view.width = Math.round(holder.clientWidth * scale);
    view.height = Math.round(holder.clientHeight * scale);
    pen.imageSmoothingQuality = 'high'; // A new size resets it.
    if (head) draw(performance.now());
  }).observe(holder);

  // Fetch the pictures only when the visitor is getting close.
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    face.src = `${FOLDER}head.webp`;
    eyes.src = `${FOLDER}eyes.webp`;
    Promise.all([face.decode(), eyes.decode()]).then(() => {
      head = createHead(face, eyes);
      if (!head) return; // No WebGL: the still picture stays.
      view.setAttribute('aria-hidden', 'true');
      pen.imageSmoothingQuality = 'high';
      draw(performance.now());
      holder.append(view);
      holder.classList.add('is-live');
      run();
    }, () => { /* The still picture stays. */ });
  }, { rootMargin: '900px 0px' });
  near.observe(holder);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }, { threshold: 0.1 }).observe(holder);
}
