import { $, motionAllowed } from './dom.js';
import { createHead } from './character-head.js';

const FOLDER = 'assets/images/character/', PICTURES = ['photo', 'body', 'head', 'eyes', 'still'];
const WIDTH = 860, HEIGHT = 970, BODY_TOP = 460; // Canvas size, and how far down the blazer starts.
const FACE = [406, 375], BLOB = 128, TRAIL = 420, SWAP = 750, LAUGH = 1300; // Sizes in canvas pixels, times in milliseconds.
const TURN = [0.27, 0.15], GAZE = [7, 5]; // Furthest head turn in radians and pupil movement in pixels: sideways, up and down.
const clamp = value => Math.max(-1, Math.min(1, value));

/** The portrait by the contact section. Its cartoon head turns to the pointer and blinks; the pointer wipes it away to show the real face, and a tap swaps the two. */
export function initCharacter() {
  const holder = $('.character');
  if (!holder || !motionAllowed()) return; // The still picture is already there.
  const sheet = () => {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    return canvas;
  };
  const canvas = sheet(), hidden = sheet(), pen = canvas.getContext('2d'), under = hidden.getContext('2d');
  if (!pen || !under) return;
  canvas.setAttribute('aria-hidden', 'true');
  const [photo, body, face, eyes, still] = PICTURES.map(() => new Image()), look = { x: 0, y: 0 }, goal = { x: 0, y: 0 }, blob = { x: FACE[0], y: FACE[1], size: 0 }, eye = { x: 0, y: 0 };
  let head = null, ready = false, frame = 0, last = 0, visible = false, real = false, swap = null, trail = [], laughUntil = 0, blinkAt = 0, pointerAt = -9999, touchAt = -9999, over = null, glanceAt = 0;

  /** The cartoon version: the blazer, with the head in front of it. */
  const drawn = (to, now) => {
    const shut = now >= blinkAt ? 1 - Math.abs((now - blinkAt) / 90 - 1) : 0, happy = Math.max(0, (laughUntil - now) / LAUGH), breath = Math.sin(now / 900);
    const alive = head?.draw({
      turnX: look.x * TURN[0], turnY: -look.y * TURN[1] + 0.012 * breath,
      gazeX: eye.x * GAZE[0], gazeY: eye.y * GAZE[1],
      blink: Math.max(0, Math.min(1, shut * 1.3)),
      tilt: look.x * 0.035 + Math.sin(now / 1300) * 0.014 + Math.sin(now / 130) * 0.045 * happy,
    });
    if (!alive) { // No WebGL: the still picture.
      to.drawImage(still, 0, 0);
      return;
    }
    to.drawImage(body, 0, BODY_TOP);
    to.drawImage(head.canvas, 0, breath * 1.5 - Math.abs(Math.sin(now / 110)) * 12 * happy);
  };
  const scene = (to, asPhoto, now) => {
    if (asPhoto) to.drawImage(photo, 0, 0);
    else drawn(to, now);
  };
  /** The liquid shape: a wobbling blob with a tail that thins out behind it. Nothing at all while it is tiny. */
  const liquid = (now, extra) => {
    const path = new Path2D();
    let empty = true;
    for (const { x, y, size, time } of trail) {
      const radius = size * (1 - (now - time) / TRAIL) * 0.9;
      if (radius < 14) continue;
      empty = false;
      path.moveTo(x + radius + extra, y);
      path.arc(x, y, radius + extra, 0, Math.PI * 2);
    }
    const size = swap ? blob.size + 1250 * swap.done ** 2 : blob.size, x = swap ? swap.x : blob.x, y = swap ? swap.y : blob.y;
    if (size > 14) {
      empty = false;
      for (let i = 0; i <= 48; i++) {
        const turn = (i / 48) * Math.PI * 2, radius = size * (1 + 0.09 * Math.sin(turn * 3 + now / 430) + 0.06 * Math.sin(turn * 2 - now / 610)) + extra;
        path[i ? 'lineTo' : 'moveTo'](x + Math.cos(turn) * radius, y + Math.sin(turn) * radius);
      }
    }
    return empty ? null : path;
  };
  const draw = now => {
    pen.clearRect(0, 0, WIDTH, HEIGHT);
    scene(pen, real, now);
    const shape = liquid(now, 0);
    if (!shape) return; // An empty mask would hide nothing.
    under.globalCompositeOperation = 'source-over';
    under.clearRect(0, 0, WIDTH, HEIGHT);
    scene(under, !real, now);
    under.globalCompositeOperation = 'destination-in';
    under.fill(shape);
    pen.globalCompositeOperation = 'source-atop'; // A bright rim, only where there is a picture.
    pen.fillStyle = '#c8ff2e';
    pen.fill(liquid(now, swap ? 9 : Math.min(9, blob.size * 0.08)));
    pen.globalCompositeOperation = 'destination-out';
    pen.fill(shape);
    pen.globalCompositeOperation = 'source-over';
    pen.drawImage(hidden, 0, 0);
  };
  const tick = now => {
    frame = visible ? requestAnimationFrame(tick) : 0;
    if (now - last < 15) return; // At most about 60 drawings a second.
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
    const quick = 1 - 0.00001 ** seconds; // Eyes arrive before the head does.
    eye.x += (goal.x - eye.x) * quick;
    eye.y += (goal.y - eye.y) * quick;
    if (now > blinkAt + 180) blinkAt = now + 2200 + Math.random() * 3200;

    const held = over && (over.mouse || now - touchAt < 700), resting = now - pointerAt > 2500 && now - touchAt > 2500;
    let size = 0, place = held ? over : null;
    if (!held && resting) { // On its own the shape drifts across the face, goes, and comes back.
      size = BLOB * 0.8 * Math.max(0, Math.sin(now / 1500));
      place = { x: FACE[0] + Math.sin(now / 1130) * 135, y: FACE[1] + Math.sin(now / 1490 + 1) * 130 };
    } else if (held) size = BLOB;
    if (place) {
      const follow = blob.size < 6 ? 1 : 1 - 0.00002 ** seconds;
      blob.x += (place.x - blob.x) * follow;
      blob.y += (place.y - blob.y) * follow;
    }
    blob.size += (size - blob.size) * (1 - 0.002 ** seconds);
    trail = trail.filter(point => now - point.time < TRAIL);
    if (blob.size > 6) {
      const from = trail.at(-1) ?? blob, steps = Math.min(8, Math.ceil(Math.hypot(blob.x - from.x, blob.y - from.y) / 10) || 1);
      for (let i = 1; i <= steps; i++) { // Fill the gaps of a fast move, so the edge stays smooth.
        trail.push({ x: from.x + ((blob.x - from.x) * i) / steps, y: from.y + ((blob.y - from.y) * i) / steps, size: blob.size, time: now });
      }
    }
    if (swap) {
      swap.done = Math.min(1, (now - swap.start) / SWAP);
      if (swap.done === 1) {
        real = !real;
        swap = null;
        trail = [];
        blob.size = 0;
        if (!real) laughUntil = now + LAUGH;
      }
    }
    draw(now);
  };
  const run = () => {
    if (ready && visible && !frame) frame = requestAnimationFrame(tick);
  };
  const place = event => {
    const box = canvas.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * WIDTH, y: ((event.clientY - box.top) / box.height) * HEIGHT, mouse: event.pointerType === 'mouse' };
  };

  addEventListener('pointermove', event => {
    if (!visible || !ready || event.pointerType !== 'mouse') return;
    const { x, y } = place(event), inside = x > 0 && x < WIDTH && y > 0 && y < HEIGHT;
    over = inside ? { x, y, mouse: true } : null;
    goal.x = clamp((x - FACE[0]) / 700);
    goal.y = clamp((y - FACE[1]) / 500);
    pointerAt = performance.now();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { over = null; });
  holder.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' || !ready) return;
    over = place(event);
    touchAt = performance.now();
  }, { passive: true });
  holder.addEventListener('click', event => {
    if (!ready || swap) return;
    const { x, y } = place(event);
    touchAt = performance.now(); // Let the new face be seen before the shape drifts again.
    swap = { x, y, start: touchAt, done: 0 };
  });

  // Fetch the pictures only when the visitor is getting close.
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    const images = [photo, body, face, eyes, still];
    images.forEach((image, i) => { image.src = `${FOLDER}${PICTURES[i]}.webp`; });
    Promise.all(images.map(image => image.decode())).then(() => {
      try { head = createHead(face, eyes); } catch { /* The still picture takes its place. */ }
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
  }, { threshold: 0.15 }).observe(holder);
}
