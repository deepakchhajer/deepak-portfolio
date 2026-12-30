import { $, $$, el, motionAllowed } from './dom.js';

const POP = '.about-copy>p,.about-note,.capability-list article,.competency-band,.platform-grid article,.team-contribution,.case-copy,.freelance-strip,.metric-grid>div,.gallery-card,.academic-body,.touchpoint-grid li,.mini-projects article,.skill-groups>div,.workflow-steps article,.research-stat,.finding,.research-method,.education-list article,.credential-list article,.faq-list details';
const WIPE = '.portrait-frame,.case-visual,.analytics-image,.academic-images';

/** Split a heading into masked words, keeping its markup and accessible name. */
function splitHeading(heading) {
  const plain = heading.cloneNode(true);
  for (const br of $$('br', plain)) br.replaceWith(' ');
  heading.setAttribute('aria-label', plain.textContent.replace(/\s+/g, ' ').trim());
  let count = 0;
  const word = text => {
    const inner = el('span', { className: 'wi' }, text);
    inner.style.setProperty('--n', count++);
    return el('span', { className: 'w' }, inner);
  };
  const walk = parent => {
    for (const node of [...parent.childNodes]) {
      if (node.nodeType === Node.ELEMENT_NODE) { walk(node); continue; }
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const parts = node.textContent.split(/(\s+)/).filter(Boolean), before = node.previousSibling;
      // Punctuation straight after an element must not wrap onto its own line.
      if (before?.nodeType === Node.ELEMENT_NODE && /^[.,!?;:]+$/.test(parts[0] ?? '')) {
        const keep = el('span', { className: 'keep' });
        before.replaceWith(keep);
        keep.append(before, word(parts.shift()));
      }
      node.replaceWith(...parts.map(part => (/^\s+$/.test(part) ? ' ' : word(part))));
    }
  };
  walk(heading);
  heading.dataset.split = '';
}

/** Count a figure up once, always ending on the exact original text. */
function countUp(figure) {
  const original = figure.textContent, match = original.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
  if (!match) return;
  const [, before, number, after] = match, decimals = number.split('.')[1]?.length ?? 0, start = performance.now();
  const tick = now => {
    const t = Math.min(Math.max((now - start) / 1100, 0), 1);
    figure.textContent = t === 1 ? original : before + (number * (1 - (1 - t) ** 4)).toFixed(decimals) + after;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export function initReveal() {
  const sections = $$('.reveal');
  document.documentElement.classList.add('js-ready');
  if (!motionAllowed()) {
    for (const section of sections) section.classList.add('is-visible');
    return;
  }
  const sectionObserver = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('is-visible');
      sectionObserver.unobserve(target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const section of sections) sectionObserver.observe(section);

  const headings = $$('.section-pad h2'), pops = $$(POP), wipes = $$(WIPE);
  headings.forEach(splitHeading);
  pops.forEach((item, i) => { item.dataset.cut = 'pop'; item.style.setProperty('--r', `${i % 2 ? 2.4 : -2.4}deg`); });
  for (const item of wipes) item.dataset.cut = 'wipe';

  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.style.setProperty('--d', `${Math.min(order++, 7) * 75}ms`);
      target.classList.add('cut-on');
      observer.unobserve(target);
      const figure = target.matches('.metric-grid>div') && $('strong', target);
      if (figure) countUp(figure);
    }
  }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
  for (const item of [...headings, ...wipes, ...pops]) observer.observe(item);
}
