import { $, $$ } from './dom.js';

/**
 * One full-size image viewer for every group marked `data-viewer`.
 * Items are links to an image, or buttons with `data-image`; `data-title` is the caption.
 * A button with `data-view-all` opens the group from its first item.
 * Without JavaScript the links still open the image itself.
 */
export function initViewer() {
  const viewer = $('.lightbox');
  if (!viewer) return;
  const image = $('.lightbox-image', viewer), caption = $('.lightbox-caption', viewer), counter = $('.lightbox-counter', viewer);
  const close = $('.lightbox-close', viewer), previous = $('.lightbox-prev', viewer), next = $('.lightbox-next', viewer);
  let list = [], index = 0, opener = null;

  const show = position => {
    index = (position + list.length) % list.length;
    const item = list[index];
    image.removeAttribute('src'); // Never show the last picture under the new caption.
    image.alt = item.dataset.alt ?? $('img', item)?.alt ?? '';
    image.src = item.dataset.image ?? item.href;
    caption.textContent = item.dataset.title;
    counter.textContent = `${index + 1} / ${list.length}`;
  };
  const shut = () => {
    viewer.hidden = true;
    document.documentElement.classList.remove('viewer-open');
    image.removeAttribute('src');
    opener?.focus();
  };

  for (const group of $$('[data-viewer]')) group.addEventListener('click', event => {
    const opened = event.target.closest('[data-title],[data-view-all]');
    if (!opened || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; // Keep "open in new tab".
    event.preventDefault();
    // Offer only what the visitor can see in this group right now.
    list = $$('[data-title]', group).filter(other => other.offsetParent !== null);
    opener = opened;
    viewer.hidden = false;
    document.documentElement.classList.add('viewer-open');
    show(Math.max(0, list.indexOf(opened)));
    close.focus();
  });
  close.addEventListener('click', shut);
  previous.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  viewer.addEventListener('click', event => { if (event.target === viewer) shut(); });

  let touchX = null;
  viewer.addEventListener('touchstart', event => { touchX = event.touches.length === 1 ? event.touches[0].clientX : null; }, { passive: true });
  viewer.addEventListener('touchend', event => {
    if (touchX === null) return;
    const moved = event.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(moved) > 50) show(index + (moved < 0 ? 1 : -1));
  }, { passive: true });

  document.addEventListener('keydown', event => {
    if (viewer.hidden) return;
    if (event.key === 'Escape') shut();
    else if (event.key === 'ArrowLeft') show(index - 1);
    else if (event.key === 'ArrowRight') show(index + 1);
    else if (event.key === 'Tab') {
      const stops = [close, previous, next], at = stops.indexOf(document.activeElement);
      event.preventDefault();
      stops[(at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
    }
  });
}
