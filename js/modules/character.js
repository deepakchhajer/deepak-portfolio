import { $, motionAllowed } from './dom.js';

// Pictures rendered from one 3D model; the numbers are pixels in those pictures.
const FOLDER = 'assets/images/character/';
const BODY = { width: 507, height: 741 };
const ARM = { y: 156, width: 273, height: 481 }; // 0 hangs down, 1-4 lifts, 5-8 swings from side to side.
const HEAD = { x: 143, width: 364, height: 351, across: 11, down: 3 }; // Looks left to right, and up to down.
const BLINK = { x: 56, y: 122, width: 265, height: 97 }; // Closed eyes for every head picture.
const WAVE = 2600;
const clamp = value => Math.max(-1, Math.min(1, value));

/** The 3D character by the contact section: looks towards the pointer, blinks, and waves on arrival and when clicked. */
export function initCharacter() {
  const holder = $('.character'), still = holder && $('img', holder);
  if (!still || !motionAllowed()) return; // The still picture is already there.
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
  if (!pen) return;
  canvas.width = BODY.width;
  canvas.height = BODY.height;
  canvas.setAttribute('aria-hidden', 'true');
  const look = { x: 0, y: 0 }, goal = { x: 0, y: 0 };
  let pictures = null, frame = 0, last = 0, visible = false, drawn = '', waveStart = -WAVE, greeted = false, blinkAt = 0, pointerAt = -9999, glanceAt = 0;

  const wave = () => { if (performance.now() - waveStart > WAVE) waveStart = performance.now(); };
  const armPicture = now => {
    const time = now - waveStart;
    if (time >= WAVE) return 0;
    if (time < 380) return Math.floor((time / 380) * 5);
    if (time > WAVE - 380) return Math.floor(((WAVE - time) / 380) * 5);
    return Math.round(6.5 - 1.5 * Math.cos(((time - 380) / 460) * Math.PI * 2));
  };
  const draw = (column, row, closed, arm) => {
    const key = [column, row, closed, arm].join();
    if (key === drawn) return; // Nothing changed, so there is nothing to do.
    drawn = key;
    const { body, arm: arms, head, blink } = pictures, x = HEAD.x;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(body, 0, 0);
    pen.drawImage(arms, arm * ARM.width, 0, ARM.width, ARM.height, 0, ARM.y, ARM.width, ARM.height);
    pen.drawImage(head, column * HEAD.width, row * HEAD.height, HEAD.width, HEAD.height, x, 0, HEAD.width, HEAD.height);
    if (!closed) return;
    pen.clearRect(x + BLINK.x, BLINK.y, BLINK.width, BLINK.height);
    pen.drawImage(blink, column * BLINK.width, row * BLINK.height, BLINK.width, BLINK.height, x + BLINK.x, BLINK.y, BLINK.width, BLINK.height);
  };
  const tick = now => {
    frame = visible ? requestAnimationFrame(tick) : 0;
    if (now - last < 30) return;
    const seconds = Math.min((now - last) / 1000, 0.06);
    last = now;
    if (now - pointerAt > 4000 && now > glanceAt) { // Nobody is pointing at anything: glance around now and then.
      const ahead = Math.random() < 0.55;
      goal.x = ahead ? 0 : Math.random() * 1.2 - 0.6;
      goal.y = ahead ? 0 : Math.random() * 0.8 - 0.4;
      glanceAt = now + 1800 + Math.random() * 2600;
    }
    const ease = 1 - 0.004 ** seconds;
    look.x += (goal.x - look.x) * ease;
    look.y += (goal.y - look.y) * ease;
    if (now > blinkAt + 130) blinkAt = now + 2200 + Math.random() * 3200;
    draw(Math.round(((look.x + 1) / 2) * (HEAD.across - 1)), Math.round(((look.y + 1) / 2) * (HEAD.down - 1)), now >= blinkAt, armPicture(now));
  };
  const run = () => {
    if (!pictures || !visible || frame) return;
    if (!greeted) { greeted = true; waveStart = performance.now() + 500; }
    frame = requestAnimationFrame(tick);
  };

  addEventListener('pointermove', event => {
    if (!visible || event.pointerType !== 'mouse') return;
    const box = canvas.getBoundingClientRect();
    goal.x = clamp((event.clientX - box.left - box.width * 0.64) / (innerWidth * 0.42));
    goal.y = clamp((event.clientY - box.top - box.height * 0.24) / (innerHeight * 0.5));
    pointerAt = performance.now();
  }, { passive: true });
  holder.addEventListener('click', wave);

  const load = async () => {
    try {
      const names = ['body', 'arm', 'head', 'blink'], images = names.map(name => Object.assign(new Image(), { src: `${FOLDER}${name}.webp` }));
      await Promise.all(images.map(image => image.decode()));
      pictures = Object.fromEntries(names.map((name, i) => [name, images[i]]));
      draw(5, 1, false, 0);
      holder.append(canvas);
      holder.classList.add('is-live');
      run();
    } catch { /* The still picture stays. */ }
  };
  // Fetch the pictures only when the visitor is getting close.
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    load();
  }, { rootMargin: '900px 0px' });
  near.observe(holder);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }, { threshold: 0.25 }).observe(holder);
}
