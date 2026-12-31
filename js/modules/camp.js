import { $, random } from './dom.js';
import { sky } from './sky.js';
import { windForce } from './wind.js';
import { createFire } from './fire.js';

const FOLDER = 'assets/images/camp/';
// Everything below is in pixels of van-night.webp.
const WIDE = 1520, HIGH = 780, FEET = 655;
const PLAYER = { x: 660, y: 265, wide: 350, high: 400, across: 8, frames: 24, pause: 95 }; // Where the player sits, and how the frames are laid out.
const FLAME = { x: 1090, y: 652, wide: 250, high: 330 }; // Middle of its foot, and its size.

/**
 * The campsite at night: a van, a fire, and somebody playing the guitar. Every picture comes twice, in moonlight and in
 * firelight; the second is added on top, brighter and darker as the fire flickers. Fetched only when it is night.
 */
export function addCamp(garden) {
  const { pen, hero } = garden, marker = $('.hero-camp', hero), started = performance.now();
  const names = ['van-night', 'van-fire', 'player-night', 'player-fire'], sparks = [];
  let pictures = null, asked = false, ready = null, fire, size = 0, drawn = 0;

  const glow = document.createElement('canvas');
  glow.width = glow.height = 128;
  const ink = glow.getContext('2d'), round = ink.createRadialGradient(64, 64, 2, 64, 64, 64);
  round.addColorStop(0, '#ff9a3c88');
  round.addColorStop(0.35, '#ff7a2433');
  round.addColorStop(1, '#ff6a1800');
  ink.fillStyle = round;
  ink.fillRect(0, 0, 128, 128);

  const load = () => {
    if (asked) return;
    asked = true;
    const loading = names.map(name => Object.assign(new Image(), { src: `${FOLDER}${name}.webp` }));
    Promise.all(loading.map(picture => picture.decode())).then(() => {
      pictures = loading;
      garden.refresh();
    }, () => { /* Without its pictures the campsite stays away. */ });
  };
  /** The pictures at the size they are shown, which is quicker to draw and looks smoother. */
  const shrink = scale => {
    const goal = Math.min(1, (garden.camp.wide * scale) / WIDE);
    if (ready && Math.abs(goal - size) < 0.001) return;
    size = goal;
    ready = pictures.map(picture => {
      const small = document.createElement('canvas'), brush = small.getContext('2d');
      small.width = Math.round(picture.naturalWidth * size);
      small.height = Math.round(picture.naturalHeight * size);
      brush.imageSmoothingQuality = 'high';
      brush.drawImage(picture, 0, 0, small.width, small.height);
      return small;
    });
  };

  const camp = { y: 0 };
  camp.draw = now => {
    const { left, top, wide } = garden.camp, fit = wide / WIDE, seconds = (now - started) / 1000, wet = sky().weather === 'rain';
    const strength = wet ? 0.7 : 0.94, flicker = (wet ? 0.74 : 0.88) + 0.06 * Math.sin(seconds * 9.3) * Math.sin(seconds * 3.1) + 0.05 * Math.sin(seconds * 17.7 + 2 * Math.sin(seconds * 2.3));
    const frame = Math.floor(now / PLAYER.pause) % PLAYER.frames, column = frame % PLAYER.across, row = Math.floor(frame / PLAYER.across);
    const van = picture => pen.drawImage(picture, left, top, wide, HIGH * fit);
    const player = picture => pen.drawImage(picture, column * PLAYER.wide * size, row * PLAYER.high * size, PLAYER.wide * size, PLAYER.high * size, left + PLAYER.x * fit, top + PLAYER.y * fit, PLAYER.wide * fit, PLAYER.high * fit);
    const lit = draw => {
      pen.globalCompositeOperation = 'lighter';
      pen.globalAlpha = flicker;
      draw();
      pen.globalAlpha = 1;
      pen.globalCompositeOperation = 'source-over';
    };
    van(ready[0]);
    lit(() => van(ready[1]));
    player(ready[2]);
    lit(() => player(ready[3]));

    const x = left + FLAME.x * fit, y = top + FLAME.y * fit, reach = 780 * fit * (0.92 + 0.12 * flicker);
    lit(() => pen.drawImage(glow, x - reach / 2, y - 130 * fit - reach / 2, reach, reach));
    fire ??= createFire(150, 198);
    if (fire) {
      fire.draw(seconds, strength);
      pen.drawImage(fire.canvas, x - (FLAME.wide * fit) / 2, y - FLAME.high * fit, FLAME.wide * fit, FLAME.high * fit);
    }
    // Sparks rise, drift with the wind and go out.
    const gone = Math.min((now - drawn) / 1000, 0.06);
    drawn = now;
    if (garden.moving && sparks.length < (wet ? 5 : 16) && Math.random() < gone * 9) sparks.push({ x: random(-45, 45), y: -120, up: random(110, 230), age: 0, life: random(1.2, 2.8), phase: random(0, 6), size: random(2, 4.6) });
    pen.fillStyle = '#ffc46b';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      spark.age += gone;
      if (spark.age > spark.life) { sparks.splice(i, 1); continue; }
      spark.y -= spark.up * gone;
      spark.x += (Math.sin(spark.age * 5 + spark.phase) * 34 - 26 * windForce()) * gone;
      pen.globalAlpha = 1 - spark.age / spark.life;
      const dot = Math.max(1, spark.size * fit * 1.4);
      pen.fillRect(x + spark.x * fit, y + spark.y * fit, dot, dot);
    }
    pen.globalAlpha = 1;
  };

  return {
    things: [],
    resize(scale) {
      const here = Boolean(marker && garden.camp);
      if (here) load();
      this.things = here && pictures ? [camp] : [];
      if (!this.things.length) return;
      shrink(scale);
      camp.y = garden.camp.top + FEET * (garden.camp.wide / WIDE);
    },
  };
}
