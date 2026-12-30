import { $, motionAllowed } from './dom.js';

/** How far grass leans at a place and time (0 upright, 1 far over): slow gusts that travel, with a small flutter on top. */
export const wind = (x, seconds) => 0.16
  + 0.17 * Math.sin(x * 0.0045 - seconds * 1.1)
  + 0.11 * Math.sin(x * 0.0115 - seconds * 1.9 + 1.3)
  + 0.035 * Math.sin(x * 0.06 - seconds * 4.4);

// Rows from back to front: [how high up the row stands, blade height, blade width, colours of the tips].
const ROWS = [
  [0.42, 50, 3, ['#7f9a35', '#93a838', '#6c8a2e']],
  [0.24, 72, 3.8, ['#93b53c', '#a9b843', '#789a33']],
  [0.06, 92, 5, ['#a6cc45', '#c0c94e', '#86ad38', '#b3d84c']],
  [-0.1, 104, 6, ['#9cc53f', '#bde052', '#7da534', '#cfd05a']],
];
const REACH = 120; // Blades this close to the pointer lean away from it.

/** Grass along the bottom of the last section that waves in the wind and parts around the pointer. */
export function initMeadow() {
  const canvas = $('.meadow'), section = canvas?.closest('section'), pen = canvas?.getContext('2d');
  if (!pen) return;
  const moving = motionAllowed(), pointer = { x: 0, y: 0, force: 0, goal: 0 };
  let width = 0, height = 0, groups = [], frame = 0, last = 0, visible = false;

  const plant = () => {
    let seed = 41; // Repeatable numbers, so the grass looks the same after every resize.
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const size = height / 190;
    groups = ROWS.flatMap(([up, tall, thick, tips], row) => {
      const base = height * (1 - up), shades = tips.map(tip => {
        const fill = pen.createLinearGradient(0, base - tall * size * 1.15, 0, base);
        fill.addColorStop(0, tip);
        fill.addColorStop(0.6, row < 2 ? '#668a30' : '#62912e');
        fill.addColorStop(1, row < 3 ? '#2f4a1800' : '#234014');
        return { fill, blades: [] };
      });
      const count = Math.round(width / (3.4 + row * 0.7));
      for (let i = 0; i < count; i++) {
        const x = ((i + next()) / count) * (width + 40) - 20;
        // Clumps: grass is taller in some places than in others.
        const clump = 0.72 + 0.28 * Math.sin(x * 0.021 + row * 2.1) * Math.sin(x * 0.0083 + row);
        shades[Math.floor(next() * shades.length)].blades.push({
          x, y: base + next() * 10 * size, tall: tall * size * clump * (0.6 + next() * 0.6), half: (thick * size * (0.7 + next() * 0.5)) / 2, bend: (next() - 0.5) * 0.5, give: 0.8 + next() * 0.5,
        });
      }
      return shades;
    });
  };
  const paint = seconds => {
    pen.clearRect(0, 0, width, height);
    for (const { fill, blades } of groups) {
      pen.fillStyle = fill;
      pen.beginPath();
      for (const { x, y, tall, half, bend, give } of blades) {
        let lean = bend + wind(x + y, seconds) * give;
        if (pointer.force > 0.01) {
          const away = x - pointer.x, gap = Math.hypot(away, y - tall * 0.6 - pointer.y);
          if (gap < REACH) lean += Math.sign(away) * (1 - gap / REACH) * pointer.force;
        }
        lean = Math.max(-1.1, Math.min(1.1, lean));
        const tipX = x + lean * tall * 0.8, tipY = y - tall * (1 - lean * lean * 0.28), midX = x + lean * tall * 0.2, midY = y - tall * 0.58;
        pen.moveTo(x - half, y);
        pen.quadraticCurveTo(midX - half, midY, tipX, tipY);
        pen.quadraticCurveTo(midX + half, midY, x + half, y);
      }
      pen.fill();
    }
  };
  const tick = now => {
    frame = visible ? requestAnimationFrame(tick) : 0;
    if (now - last < 30) return; // About 30 drawings a second.
    last = now;
    pointer.force += (pointer.goal - pointer.force) * 0.14;
    paint(now / 1000);
  };
  const resize = () => {
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    plant();
    paint(performance.now() / 1000);
  };

  section.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const box = canvas.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
    pointer.goal = 0.9;
  }, { passive: true });
  section.addEventListener('pointerleave', () => { pointer.goal = 0; });
  new ResizeObserver(resize).observe(canvas);
  if (moving) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !frame) frame = requestAnimationFrame(tick);
  }).observe(canvas);
}
