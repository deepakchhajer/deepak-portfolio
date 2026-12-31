import { $, $$ } from './dom.js';
import { freshOrder, shuffle } from './mix.js';

/** Academic designs: another piece takes the large frame on every refresh, and the others change places. */
export function initProjects() {
  for (const wall of $$('[data-mix]')) {
    const pieces = new Map($$('li[data-piece]', wall).map(item => [item.dataset.piece, item]));
    const [first, ...others] = freshOrder([...pieces.keys()], `mix-${wall.dataset.mix}`, 1);
    const last = $('li:not([data-piece])', wall); // "See all" stays at the end.
    for (const [i, name] of [first, ...shuffle(others)].entries()) {
      const item = pieces.get(name);
      item.classList.toggle('is-large', i === 0 && wall.classList.contains('frames-wall'));
      wall.insertBefore(item, last);
    }
  }
  const pair = $('.project-pair');
  if (pair) for (const name of freshOrder(['dcera', 'pisces'], 'mix-pair', 1)) pair.append($(`[data-project=${name}]`, pair));
}
