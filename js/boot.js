// Runs before first paint. Kept tiny and separate so no inline script is needed.
(() => {
  const root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('motion');
  try {
    if (!location.hash && !sessionStorage.getItem('intro')) {
      sessionStorage.setItem('intro', '1');
      root.classList.add('intro');
    }
  } catch { /* Storage can be blocked: skip the intro. */ }
})();
