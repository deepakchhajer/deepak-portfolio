import { $, $$, el, motionAllowed } from './dom.js';

/** Colour panels sweep over, the page jumps underneath, then the panels lift. */
export function initSectionCuts() {
  if (!motionAllowed()) return; // Links keep their normal browser behaviour.
  const root = document.documentElement;
  const label = el('span', { className: 'sticker' });
  const wipe = el('div', { className: 'cut-wipe' }, el('b'), el('b'), el('b'), label);
  wipe.setAttribute('aria-hidden', 'true');
  document.body.append(wipe);
  const panels = $$('b', wipe);
  let destination = null;

  const jump = hash => {
    root.style.scrollBehavior = 'auto';
    location.hash = hash; // Keeps history and keyboard focus order.
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant', block: 'start' });
  };
  const pause = ms => new Promise(done => { setTimeout(done, ms); });
  // On a slow device the time limit wins, so a cut can never leave the page covered.
  const sweep = (from, to) => Promise.race([pause(900), Promise.all(panels.map((panel, i) => panel.animate(
    [{ transform: `translateY(${from})` }, { transform: `translateY(${to})` }],
    { duration: 330, delay: i * 55, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' },
  ).finished))]);

  const cutTo = async hash => {
    const busy = destination !== null, name = hash.slice(1);
    destination = hash;
    label.textContent = name.charAt(0).toUpperCase() + name.slice(1);
    if (busy) return; // The running cut will land on the newest choice.
    wipe.style.display = 'block';
    try {
      label.animate(
        [{ opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1.04, offset: 0.3 }, { opacity: 1, scale: 1, offset: 0.7 }, { opacity: 0, scale: 0.96 }],
        { duration: 560, delay: 230, easing: 'ease-out', fill: 'both' },
      );
      await sweep('101%', '0%');
      const landed = destination;
      jump(landed);
      await pause(130);
      if (destination !== landed) jump(destination);
      await sweep('0%', '-101%');
    } catch {
      jump(destination);
    } finally {
      wipe.style.display = 'none';
      root.style.scrollBehavior = '';
      destination = null;
    }
  };

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]:not(.skip-link)');
    if (!link || !document.getElementById(link.hash.slice(1))) return;
    event.preventDefault();
    cutTo(link.hash);
  });
}
