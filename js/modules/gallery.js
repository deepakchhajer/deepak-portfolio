import { $, $$, el } from './dom.js';
import { freshOrder } from './mix.js';
import { THUMBNAILS } from './thumbnails.js';

const FIRST = 6, MORE = 12; // Cards shown at the start, and how many each click adds.
const nameOf = card => card.dataset.image.split('/').pop();

/** A card like the ones in index.html, for a thumbnail from thumbnails.js. */
function makeCard([file, category, title, alt], label) {
  const image = el('img', { width: 720, height: 405, loading: 'lazy', decoding: 'async', alt });
  image.src = `assets/thumbnails/small/${file}.webp`; // After `loading`, so that it is not fetched at once.
  const card = el('button', { className: 'gallery-card', type: 'button' },
    el('span', { className: 'gallery-image-wrap' }, image),
    el('span', { className: 'gallery-card-meta' }, el('span', { className: 'gallery-category' }, label), el('span', { className: 'gallery-title' }, title)));
  Object.assign(card.dataset, { category, title, image: `assets/thumbnails/selected/${file}.webp` });
  return card;
}

/** Thumbnails: other ones come first on every refresh. Also the filters and "show more". Full-size viewing is in viewer.js. */
export function initGallery() {
  const grid = $('.gallery-grid');
  if (!grid) return;
  const written = $$('.gallery-card', grid), labels = Object.fromEntries(written.map(card => [card.dataset.category, $('.gallery-category', card).textContent]));
  const all = new Map([...written, ...THUMBNAILS.map(item => makeCard(item, labels[item[1]]))].map(card => [nameOf(card), card]));
  const cards = freshOrder([...all.keys()], 'mix-thumbnails', FIRST, name => all.get(name).dataset.category).map(name => all.get(name));
  grid.append(...cards);

  const filters = $$('.filter-button'), status = $('.gallery-status'), expand = $('.gallery-expand'), count = $('[data-filter=all] span');
  if (count) count.textContent = cards.length;
  let key = 'all', limit = FIRST;
  const show = () => {
    const wanted = cards.filter(card => key === 'all' || card.dataset.category === key), left = Math.max(0, wanted.length - limit), shown = wanted.slice(0, limit);
    for (const card of cards) card.hidden = !shown.includes(card);
    if (expand) {
      expand.hidden = !left;
      expand.textContent = `Show ${Math.min(MORE, left)} more ↓`;
    }
    return { shown, total: wanted.length };
  };
  const announce = ({ shown, total }) => {
    if (status) status.textContent = `Showing ${shown.length} of ${total} thumbnails.`;
  };
  show();

  expand?.addEventListener('click', () => {
    const before = limit;
    limit += MORE;
    grid.classList.add('is-expanded');
    const result = show();
    announce(result);
    result.shown[before]?.focus({ preventScroll: true }); // Keep keyboard users in place.
  });
  for (const button of filters) button.addEventListener('click', () => {
    key = button.dataset.filter;
    limit = MORE;
    grid.classList.add('is-expanded');
    for (const other of filters) {
      other.classList.toggle('is-active', other === button);
      other.setAttribute('aria-pressed', String(other === button));
    }
    announce(show());
  });
}
