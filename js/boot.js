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
})();
