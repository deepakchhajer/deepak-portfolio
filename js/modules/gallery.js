import { $, $$ } from './dom.js';

/** Thumbnail filters and the "view all" button. Full-size viewing is in viewer.js. */
export function initGallery() {
  const grid = $('.gallery-grid');
  if (!grid) return;
  const cards = $$('.gallery-card', grid), filters = $$('.filter-button');
  const status = $('.gallery-status'), expand = $('.gallery-expand');
  const announce = text => { if (status) status.textContent = text; };
  const showAll = () => {
    grid.classList.add('is-expanded');
    if (expand) { expand.setAttribute('aria-expanded', 'true'); expand.hidden = true; }
  };

  expand?.addEventListener('click', () => {
    const firstNew = cards[6];
    showAll();
    announce(`Showing all ${cards.length} thumbnails.`);
    firstNew?.focus({ preventScroll: true }); // The button is gone, so keep keyboard users in place.
  });

  for (const button of filters) button.addEventListener('click', () => {
    const key = button.dataset.filter;
    showAll();
    for (const card of cards) card.hidden = key !== 'all' && card.dataset.category !== key;
    for (const other of filters) {
      other.classList.toggle('is-active', other === button);
      other.setAttribute('aria-pressed', String(other === button));
    }
    const shown = cards.filter(card => !card.hidden).length;
    announce(`Showing ${shown} ${shown === 1 ? 'thumbnail' : 'thumbnails'}.`);
  });
}
