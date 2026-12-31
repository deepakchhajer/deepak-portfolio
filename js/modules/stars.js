import { $$, random } from './dom.js';
import { sky, onSkyChange } from './sky.js';

const FULL = Math.PI * 2;

/** Stars that twinkle, each in its own time, over both landscapes. Drawn only on nights without rain. */
export function initStars() {
  for (const holder of $$('.stars')) addStars(holder, holder.closest('section'));
}

function addStars(holder, section) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
  if (!pen) return;
  let stars = [], width = 0, height = 0, frame = 0, last = 0, pace = 30, busy = 0, visible = false;
  holder.append(canvas);

  /** A star with four thin rays. */
  const sparkle = document.createElement('canvas');
  sparkle.width = sparkle.height = 48;
  const ink = sparkle.getContext('2d'), glow = ink.createRadialGradient(24, 24, 0, 24, 24, 13);
  glow.addColorStop(0, '#fff');
  glow.addColorStop(0.16, '#e9f1ff');
  glow.addColorStop(0.3, '#b9cfff4d');
  glow.addColorStop(1, '#9dbaff00');
  ink.fillStyle = glow;
  ink.fillRect(0, 0, 48, 48);
  ink.fillStyle = '#f4f8ffb3';
  for (const [wide, high] of [[23, 0.9], [0.9, 23]]) {
    ink.beginPath();
    ink.moveTo(24 - wide, 24);
    ink.lineTo(24, 24 - high);
    ink.lineTo(24 + wide, 24);
    ink.lineTo(24, 24 + high);
    ink.fill();
  }

  const resize = () => {
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    width = holder.clientWidth;
    height = holder.clientHeight;
    if (!width) return; // It is not night.
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    stars = Array.from({ length: Math.round(Math.min(110, 30 + width / 18)) }, () => ({ x: random(0, width), y: random(0, height * 0.9), size: random(5, 17) * (Math.random() < 0.18 ? 1.6 : 1), speed: random(0.6, 2.4), phase: random(0, FULL) }));
  };
  const awake = () => visible && width > 0 && sky().time === 'night' && sky().weather !== 'rain';
  const tick = now => {
    frame = awake() ? requestAnimationFrame(tick) : 0;
    if (!frame || now - last < pace) return; // About 30 drawings a second.
    const begun = performance.now();
    last = now;
    pen.clearRect(0, 0, width, height);
    for (const { x, y, size, speed, phase } of stars) {
      const shine = 0.5 + 0.5 * Math.sin((now / 1000) * speed + phase), wide = size * (0.7 + 0.3 * shine);
      pen.globalAlpha = 0.12 + 0.88 * shine * shine;
      pen.drawImage(sparkle, x - wide / 2, y - wide / 2, wide, wide);
    }
    pen.globalAlpha = 1;
    // A slow device draws half as often from here on.
    busy += ((performance.now() - begun > 4 ? 1 : 0) - busy) * 0.04;
    if (busy > 0.5) pace = 60;
  };
  const run = () => {
    if (!frame && awake()) frame = requestAnimationFrame(tick);
  };

  new ResizeObserver(() => {
    resize();
    run();
  }).observe(holder);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }).observe(section);
  onSkyChange(run);
}
