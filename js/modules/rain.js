import { $, random, motionAllowed } from './dom.js';
import { sky, onSkyChange } from './sky.js';

const LAYERS = [{ share: 0.62, long: 15, speed: 760, line: 1, color: '#d6e6f54d' }, { share: 0.38, long: 27, speed: 1150, line: 1.5, color: '#e4effa7a' }]; // Far and near.
const SLANT = 0.24; // It falls to the left, as the wind blows.

/** Rain over the two landscapes and the footer, where its button is. It is drawn only in rainy weather, and only while it can be seen. */
export function initRain() {
  if (motionAllowed()) for (const [host, before] of [['.hero', '.garden'], ['.contact', '.meadow'], ['.site-footer', '.footer-strip']]) if ($(host)) addRain($(host), $(before));
}

function addRain(host, before) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
  if (!pen || !before) return;
  let drops = [], rings = [], width = 0, height = 0, frame = 0, last = 0, visible = false, level = 0; // `level`: it starts and stops softly, 0 to 1.
  canvas.className = 'rain';
  canvas.setAttribute('aria-hidden', 'true');
  before.after(canvas);

  const resize = () => {
    width = host.clientWidth;
    height = host.clientHeight;
    canvas.width = width;
    canvas.height = height;
    const count = Math.min(260, Math.round((width * height) / 6200));
    drops = LAYERS.map(layer => Array.from({ length: Math.round(count * layer.share) }, () => ({ x: random(0, width * 1.3), y: random(-60, height), end: random(height * 0.5, height) })));
  };
  const tick = now => {
    const raining = sky().weather === 'rain';
    frame = visible && (raining || level > 0) ? requestAnimationFrame(tick) : 0;
    if (!frame) return pen.clearRect(0, 0, width, height);
    if (now - last < 24) return;
    const seconds = Math.min((now - last) / 1000, 0.06);
    last = now;
    level = Math.max(0, Math.min(1, level + (raining ? seconds : -seconds) / 1.1));
    pen.clearRect(0, 0, width, height);
    pen.globalAlpha = level;
    LAYERS.forEach(({ long, speed, line, color }, i) => {
      pen.strokeStyle = color;
      pen.lineWidth = line;
      pen.beginPath();
      for (const drop of drops[i]) {
        drop.y += speed * seconds;
        drop.x -= speed * SLANT * seconds;
        if (drop.y > drop.end) { // It lands, and starts again above.
          if (i && rings.length < 60) rings.push({ x: drop.x, y: drop.end, age: 0 });
          drop.y = random(-160, -20);
          drop.x = random(0, width * 1.3);
          drop.end = random(height * 0.5, height);
        }
        pen.moveTo(drop.x, drop.y);
        pen.lineTo(drop.x + long * SLANT, drop.y - long);
      }
      pen.stroke();
    });
    pen.strokeStyle = '#e4effa';
    pen.lineWidth = 1;
    rings = rings.filter(ring => (ring.age += seconds) < 0.32);
    for (const { x, y, age } of rings) {
      pen.globalAlpha = 0.5 * level * (1 - age / 0.32);
      pen.beginPath();
      pen.ellipse(x, y, 2 + age * 22, 1 + age * 8, 0, 0, 6.3);
      pen.stroke();
    }
    pen.globalAlpha = 1;
  };
  const run = () => {
    if (visible && !frame && sky().weather === 'rain') frame = requestAnimationFrame(tick);
  };
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }).observe(host);
  onSkyChange(run);
}
