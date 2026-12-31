import { sky, onSkyChange } from './sky.js';

const FORCE = { clear: 1, cloudy: 0.9, windy: 1.9, rain: 1.35 };
let force = FORCE[sky().weather];
onSkyChange(() => { force = FORCE[sky().weather]; });

/** How hard it blows in this weather: 1 on a clear day. */
export const windForce = () => force;

/**
 * One wind for the whole page, blowing from right to left. How far something leans at a place and time:
 * 0 is upright, -1 is far over to the left. Slow gusts that travel, with a small flutter on top.
 */
export const wind = (x, seconds) => force * (-0.16
  - 0.17 * Math.sin(x * 0.0045 + seconds * 1.1)
  - 0.11 * Math.sin(x * 0.0115 + seconds * 1.9 + 1.3)
  - 0.035 * Math.sin(x * 0.06 + seconds * 4.4));
