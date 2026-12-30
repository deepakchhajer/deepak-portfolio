import { $$, el, motionAllowed } from './dom.js';

const CLICKABLE = 'a[href],button:not(:disabled),summary,label,[role="button"]';

/**
 * Viewfinder brackets that trail the pointer and snap around anything clickable.
 * The pointer itself is an ordinary CSS cursor (nature.css), so it never lags and needs no script.
 */
export function initCursor() {
  if (!motionAllowed() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const root = document.documentElement, label = el('b');
  const finder = el('div', { className: 'finder' }, el('i'), el('i'), el('i'), el('i'), label);
  finder.setAttribute('aria-hidden', 'true');
  document.body.append(finder);
  const now = { x: 0, y: 0, w: 30, h: 30 }, mouse = { x: 0, y: 0 };
  let frame = 0, item = null;

  /** Where the brackets should be: around the item, around a petal, or close to the pointer. */
  const goal = () => {
    if (item?.isConnected) {
      const box = item.getBoundingClientRect(), gap = 6;
      return { x: box.left - gap, y: box.top - gap, w: box.width + gap * 2, h: box.height + gap * 2 };
    }
    const size = root.classList.contains('on-petal') ? 50 : 30;
    return { x: mouse.x - size / 2, y: mouse.y - size / 2, w: size, h: size };
  };
  const follow = () => {
    const to = goal();
    let left = 0;
    for (const key in now) {
      now[key] += (to[key] - now[key]) * 0.24;
      left = Math.max(left, Math.abs(to[key] - now[key]));
    }
    finder.style.transform = `translate3d(${now.x}px, ${now.y}px, 0)`;
    finder.style.width = `${now.w}px`;
    finder.style.height = `${now.h}px`;
    frame = left > 0.3 ? requestAnimationFrame(follow) : 0;
  };
  const update = target => {
    const petal = root.classList.contains('on-petal');
    if (target !== undefined) item = target?.closest?.(CLICKABLE) ?? null;
    const words = petal ? 'Move me' : item?.matches('[data-title]') ? 'View' : '';
    finder.classList.toggle('is-open', petal || Boolean(item));
    finder.classList.toggle('is-small', petal || (item?.offsetHeight ?? 0) < 90);
    finder.classList.toggle('has-label', Boolean(words));
    if (words) label.textContent = words;
    frame ||= requestAnimationFrame(follow);
  };

  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    mouse.x = event.clientX;
    mouse.y = event.clientY;
    if (!finder.classList.contains('is-on')) {
      Object.assign(now, { x: mouse.x - 15, y: mouse.y - 15 });
      finder.classList.add('is-on');
    }
    update(event.target);
  }, { passive: true });
  // The page can move under a still pointer.
  addEventListener('scroll', () => {
    if (finder.classList.contains('is-on')) update(document.elementFromPoint(mouse.x, mouse.y));
  }, { passive: true });
  new MutationObserver(() => update()).observe(root, { attributes: true, attributeFilter: ['class'] });
  root.addEventListener('pointerleave', () => finder.classList.remove('is-on'));

  // A click squeezes the brackets like a camera focusing.
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button) return;
    for (const corner of $$('i', finder)) corner.animate([{ borderColor: '#0866b8' }, { borderColor: '#e2322c', offset: 0.3 }, { borderColor: '#0866b8' }], 420);
    finder.animate([{ scale: 1 }, { scale: 0.93, offset: 0.35 }, { scale: 1 }], { duration: 300, easing: 'ease-out' });
  }, { passive: true });
}
