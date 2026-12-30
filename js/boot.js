// Runs before first paint. Kept tiny and separate so no inline script is needed.
// html.motion switches every animation on. The visitor's own choice wins; otherwise the device setting decides.
(() => {
  const root = document.documentElement;
  let choice = null;
  try { choice = localStorage.getItem('motion'); } catch { /* Storage can be blocked. */ }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (choice ? choice === 'off' : calm) return;
  root.classList.add('motion');
  try {
    if (!location.hash && !sessionStorage.getItem('intro')) {
      sessionStorage.setItem('intro', '1');
      root.classList.add('intro');
    }
  } catch { /* Storage can be blocked: skip the intro. */ }
})();
