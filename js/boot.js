// Runs before first paint. Kept tiny and separate so no inline script is needed.
// html.motion switches every animation on. It is always added: animation is a permanent part of this site.
(() => {
  const root = document.documentElement;
  root.classList.add('motion');
  try {
    if (!location.hash && !sessionStorage.getItem('intro')) {
      sessionStorage.setItem('intro', '1');
      root.classList.add('intro');
    }
  } catch { /* Storage can be blocked: skip the intro. */ }

  // The sky follows the visitor's own clock and time zone: html[data-time] and html[data-weather].
  // The weather is made up, not a forecast: nothing is looked up or sent anywhere. Rain has fixed hours on the visitor's
  // clock: 6 to 7 in the morning, and in South Asia's rainy season (June to September) also 5 to 6 in the evening.
  // The rest of the day is clear, windy or cloudy, chosen from the time zone and the date, and changes every three hours.
  // To see any scene, add for example ?time=night&weather=rain to the address. The buttons in the footer (sky-switch.js) choose
  // the time of day too: `skychoice` says which one, and html[data-choice] holds it. It lasts until the tab is closed.
  // `rainchoice` (rain-switch.js) starts or stops the rain in the same way.
  const BAR = { morning: '#7d9cbd', day: '#3f7196', evening: '#54416f', night: '#0b1533' }; // Colour of the browser's own bar on phones.
  const WEATHERS = ['clear', 'cloudy', 'windy', 'rain'], asked = new URLSearchParams(location.search);
  let choice = asked.get('time');
  try { choice ??= sessionStorage.getItem('sky'); } catch { /* Storage can be blocked: the clock decides. */ }
  let wet = null; // 'on' or 'off' once the rain button was used.
  try { wet = sessionStorage.getItem('rain'); } catch { /* Storage can be blocked: the clock decides. */ }
  const choose = name => { root.dataset.choice = Object.hasOwn(BAR, name ?? '') ? name : 'auto'; };
  const luck = text => { // The same text always gives the same number, 0 to 1.
    let mix = 2166136261;
    for (const letter of text) mix = Math.imul(mix ^ letter.charCodeAt(0), 16777619);
    mix = Math.imul(mix ^ (mix >>> 15), 2246822507);
    mix = Math.imul(mix ^ (mix >>> 13), 3266489909);
    return ((mix ^ (mix >>> 16)) >>> 0) / 4294967296;
  };
  const rained = weather => (wet === 'on' ? 'rain' : wet === 'off' && weather === 'rain' ? 'cloudy' : weather);
  const read = () => {
    const now = new Date(), hour = now.getHours() + now.getMinutes() / 60, zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const time = hour < 5 || hour >= 19 ? 'night' : hour < 9.5 ? 'morning' : hour < 16.5 ? 'day' : 'evening';
    const monsoon = /Kolkata|Calcutta|Dhaka|Kathmandu|Katmandu|Colombo|Karachi/.test(zone) && now.getMonth() > 4 && now.getMonth() < 9;
    const rain = now.getHours() === 6 || (monsoon && now.getHours() === 17), pick = luck(`${zone} ${now.toDateString()} ${Math.floor(hour / 3)}`);
    const weather = rain ? 'rain' : pick < 0.2 ? 'cloudy' : pick < 0.45 ? 'windy' : 'clear';
    return { time: root.dataset.choice === 'auto' ? time : root.dataset.choice, weather: rained(WEATHERS.includes(asked.get('weather')) ? asked.get('weather') : weather) };
  };
  /** `quick`: change at once if neither landscape is in view, so a button in the footer answers without a pause. */
  const show = quick => {
    const { time, weather } = read(), first = !root.dataset.time;
    if (time === root.dataset.time && weather === root.dataset.weather) return;
    const change = () => {
      Object.assign(root.dataset, { time, weather });
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[time]);
      if (!first) document.dispatchEvent(new Event('skychange'));
    };
    const unseen = () => [...document.querySelectorAll('.scene')].every(scene => { const { top, bottom } = scene.getBoundingClientRect(); return bottom < 0 || top > innerHeight; });
    if (first || document.hidden || !document.startViewTransition || (quick === true && unseen())) change();
    else document.startViewTransition(change); // One sky fades into the next.
  };
  choose(choice);
  show();
  document.addEventListener('skychoice', ({ detail }) => {
    choose(detail);
    try { sessionStorage.setItem('sky', root.dataset.choice); } catch { /* It still works, until the page is left. */ }
    show();
  });
  document.addEventListener('rainchoice', ({ detail }) => {
    wet = detail ? 'on' : 'off';
    try { sessionStorage.setItem('rain', wet); } catch { /* It still works, until the page is left. */ }
    show(true);
  });
  setInterval(() => show(), 30000);
  document.addEventListener('visibilitychange', () => show());
})();
