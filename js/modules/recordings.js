// Real recordings of nature that play for as long as they are wanted. Nothing is downloaded before that.
// Each file fades in and out by itself, so the next round starts OVERLAP seconds before the last one ends and no gap is heard.
const FOLDER = 'assets/audio/', OVERLAP = 3, LEVELS = { rain: 0.6, birds: 0.6 };
const made = {};

/** The recording called `name`: rain or birds. The same one is shared by the footer button and the music. */
export const recording = name => made[name] ??= create(name);

function create(name) {
  const wishes = new Set(), watchers = [];
  let players = [], turn = 0, timer = 0, level = 0, refused = false;

  const tick = () => { // Ten times a second: move towards the wanted loudness, and start the next round in time.
    const goal = wishes.size && !document.hidden ? LEVELS[name] : 0;
    level += Math.max(-0.05, Math.min(0.03, goal - level));
    for (const player of players) player.volume = level;
    if (!level && !goal) {
      for (const player of players) player.pause();
      clearInterval(timer);
      timer = 0;
      return;
    }
    const now = players[turn];
    if (!now.loop && now.duration && now.currentTime > now.duration - OVERLAP) {
      turn = 1 - turn;
      players[turn].currentTime = 0;
      players[turn].play().catch(() => { // Some phones allow only the player that was started by a tap: that one repeats alone.
        turn = 1 - turn;
        players[turn].loop = true;
      });
    }
  };
  const update = () => {
    if (wishes.size && !document.hidden && !timer) {
      if (!players.length) players = [0, 1].map(() => Object.assign(new Audio(`${FOLDER}${name}.mp3?v=2`), { volume: 0 }));
      timer = setInterval(tick, 100);
      players[turn].play().catch(() => { // Blocked, or the file did not arrive.
        if (!timer || document.hidden) return;
        clearInterval(timer);
        timer = level = 0;
        wishes.clear();
        for (const watcher of watchers) watcher(false);
      });
    }
    for (const watcher of watchers) watcher(wishes.size > 0);
  };
  document.addEventListener('visibilitychange', update); // Silent while the visitor is in another tab.

  return {
    /** `who` (button or music) wants it on or off. Turned off with the button, it stays off until the button turns it on. */
    want(who, on) {
      if (who === 'button') {
        refused = !on;
        if (!on) wishes.clear();
      }
      if (on && !refused) wishes.add(who);
      else wishes.delete(who);
      update();
    },
    watch(callback) { watchers.push(callback); },
  };
}
