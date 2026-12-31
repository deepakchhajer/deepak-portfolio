// Which sky it is right now. boot.js decides it, and says `skychange` when it changes.
const LIGHT = { morning: [1, 0.94, 0.86], day: [1, 1, 1], evening: [1, 0.74, 0.54], night: [0.27, 0.36, 0.6] };
const GREY = { clear: 1, windy: 1, cloudy: 0.88, rain: 0.78 };

/** { time: morning, day, evening or night; weather: clear, cloudy, windy or rain }. */
export const sky = () => {
  const { time = 'day', weather = 'clear' } = document.documentElement.dataset;
  return { time, weather };
};
/** The colour of the light on the tree, the grass and the petals: red, green and blue, 0 to 1. */
export const skyLight = () => {
  const { time, weather } = sky();
  return LIGHT[time].map(part => part * GREY[weather]);
};
/** The hour on the visitor's clock, or one that suits the scene when the address asks for one, as in ?time=night. */
export const hourNow = () => {
  const asked = new URLSearchParams(location.search).get('time'), usual = { morning: 8, day: 14, evening: 18, night: 21 };
  return Object.hasOwn(usual, asked) ? usual[asked] : new Date().getHours();
};
export const onSkyChange = callback => document.addEventListener('skychange', callback);
