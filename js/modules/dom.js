// Small shared helpers.
export const $ = (selector, scope = document) => scope.querySelector(selector);
export const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

/** Create an element from text and children only. Never parses HTML. */
export const el = (tag, { className, ...props } = {}, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  Object.assign(node, props);
  node.append(...children);
  return node;
};

export const random = (min, max) => min + Math.random() * (max - min);

/** Set in boot.js for every visitor. */
export const motionAllowed = () => document.documentElement.classList.contains('motion');

/** Run a callback at most once per frame. */
export const perFrame = callback => {
  let queued = false;
  return () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; callback(); });
  };
};
