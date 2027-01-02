import { el, motionAllowed } from './dom.js';

// The only places where the cursor grows a badge: [where, words, icon, colour]. Icons: 0 like, 1 play, 2 bell, 3 comment.
const PLACES = [
  ['.gallery-card', 'View', 1, '#d81b33'],
  ['.frame', 'View', 0, '#c2255c'],
  ['.platform-grid article:has(.platform-youtube)', 'Publish', 1, '#d81b33'],
  ['.platform-grid article:has(.platform-instagram)', 'Engage', 0, '#c2255c'],
  ['.platform-grid article:has(.platform-discord)', 'Chat', 3, '#5b3fe0'],
  ['.bird-spot', 'Say hello', 0, '#1f5fb4'],
  ['.character', 'Say hi', 3, '#5b3fe0'],
  ['.contact [data-book]', 'Pick a time', 2, '#7a5200'],
];
const LEAF = ['', 'Move me', 0, '#2f6b1f'];

/** A badge that pops out beside the pointer in chosen places, trails it and tilts with its speed. */
function initBadge() {
  const root = document.documentElement, icon = el('i'), words = el('b');
  const badge = el('div', { className: 'cursor-badge', ariaHidden: 'true' }, el('span', {}, icon, words));
  document.body.append(badge);
  const mouse = { x: 0, y: 0 };
  let x = 0, y = 0, tilt = 0, frame = 0, place = null, target = null;

  const follow = () => {
    // Stay on screen: switch sides near the right and bottom edges.
    const goalX = mouse.x + (mouse.x > innerWidth - 170 ? -badge.offsetWidth - 10 : 26);
    const goalY = mouse.y + (mouse.y > innerHeight - 70 ? -50 : 24);
    const moveX = (goalX - x) * 0.18;
    x += moveX;
    y += (goalY - y) * 0.18;
    tilt += (Math.max(-16, Math.min(16, moveX * 1.4)) - tilt) * 0.2;
    badge.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`;
    const resting = Math.abs(goalX - x) + Math.abs(goalY - y) + Math.abs(tilt) < 0.4;
    frame = place && !resting ? requestAnimationFrame(follow) : 0;
  };
  const update = () => {
    const next = root.classList.contains('on-petal') ? LEAF : PLACES.find(([where]) => target?.closest?.(where)) ?? null;
    if (next && next !== place) {
      words.textContent = next[1];
      icon.style.backgroundPosition = `${next[2] * (100 / 3)}% 0`;
      badge.style.setProperty('--badge', next[3]);
      if (!place) { x = mouse.x + 4; y = mouse.y + 4; } // Grow out of the pointer.
    }
    place = next;
    badge.classList.toggle('is-on', Boolean(place));
    if (place && !frame) frame = requestAnimationFrame(follow);
  };
  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    mouse.x = event.clientX;
    mouse.y = event.clientY;
    target = event.target;
    update();
  }, { passive: true });
  addEventListener('scroll', () => { // The page can move under a still pointer.
    if (!target) return;
    target = document.elementFromPoint(mouse.x, mouse.y);
    update();
  }, { passive: true });
  root.addEventListener('pointerleave', () => { target = null; update(); });
  document.addEventListener('click', () => { // A click can open a window on top of the item.
    requestAnimationFrame(() => {
      if (target) target = document.elementFromPoint(mouse.x, mouse.y);
      update();
    });
  });
  new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ['class'] });
}

/**
 * Small like, play, bell and comment reactions that float up when a main button is clicked, as in a live stream.
 * The pointer itself is an ordinary CSS cursor (nature.css), so it never lags and needs no script.
 */
export function initCursor() {
  if (!motionAllowed() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  initBadge();
  let turn = 0;
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button || !event.target.closest?.('.button,.nav-cta')) return;
    for (let i = 0; i < 3; i++) {
      const bit = el('i', { className: 'reaction', ariaHidden: 'true' }), side = (i - 1) * 24 + Math.random() * 14 - 7, rise = 70 + Math.random() * 45;
      bit.style.left = `${event.clientX}px`;
      bit.style.top = `${event.clientY}px`;
      bit.style.backgroundPosition = `${(turn++ % 4) * (100 / 3)}% 0`;
      document.body.append(bit);
      bit.animate([
        { transform: 'translate(0, 0) scale(.2)', opacity: 0 },
        { transform: `translate(${side * 0.6}px, ${-rise * 0.4}px) rotate(${side * 0.5}deg) scale(1)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${side * 1.3}px, ${-rise}px) rotate(${-side * 0.5}deg) scale(.7)`, opacity: 0 },
      ], { duration: 950 + i * 110, delay: i * 45, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' }).finished.catch(() => {}).then(() => bit.remove());
    }
  }, { passive: true });
}
