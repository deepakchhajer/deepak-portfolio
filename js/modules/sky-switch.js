import { $, $$ } from './dom.js';

/** Footer buttons that change the time of day on the page. "Auto" follows the visitor's own clock. boot.js does the change. */
export function initSkySwitch() {
  const holder = $('.sky-switch');
  if (!holder) return;
  const buttons = $$('button', holder);
  const mark = () => {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.choice === document.documentElement.dataset.choice));
  };
  for (const button of buttons) {
    button.addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('skychoice', { detail: button.dataset.choice }));
      const address = new URL(location.href);
      if (address.searchParams.has('time')) { // A time in the address would win again after a refresh.
        address.searchParams.delete('time');
        history.replaceState(history.state, '', address);
      }
      mark();
    });
  }
  mark();
  holder.hidden = false;
}
