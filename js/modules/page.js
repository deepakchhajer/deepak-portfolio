import { $, $$ } from './dom.js';

/** Footer year and text fallbacks for logos that fail to load. */
export function initPage() {
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
  for (const logo of $$('.tool-logo')) {
    const showFallback = () => logo.closest('.tool-logo-surface')?.classList.add('logo-unavailable');
    if (logo.complete && logo.currentSrc && !logo.naturalWidth) showFallback();
    else logo.addEventListener('error', showFallback, { once: true });
  }
}
