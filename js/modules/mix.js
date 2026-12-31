/** The list in a random order. */
export function shuffle(list) {
  const mixed = [...list];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
}

/**
 * A new order on every refresh. The first `places` names are ones that were not in front before; once all of them
 * have had a turn, the longest unseen come first. `kind`, if given, keeps more than two of a kind out of the front.
 * What was shown is remembered in this browser tab only, and nothing is sent anywhere.
 */
export function freshOrder(names, key, places, kind) {
  let seen = [];
  try { seen = JSON.parse(sessionStorage.getItem(key)); } catch { /* Storage can be blocked: the order is still random. */ }
  if (!Array.isArray(seen)) seen = [];
  seen = seen.filter(name => names.includes(name));
  const waiting = [...shuffle(names.filter(name => !seen.includes(name))), ...seen], count = {}, front = [];
  for (const name of waiting) {
    if (front.length === places) break;
    const group = kind?.(name) ?? name;
    if ((count[group] ?? 0) >= 2) continue;
    count[group] = (count[group] ?? 0) + 1;
    front.push(name);
  }
  const rest = waiting.filter(name => !front.includes(name));
  try { sessionStorage.setItem(key, JSON.stringify([...seen.filter(name => !front.includes(name)), ...front])); } catch { /* As above. */ }
  return [...front, ...rest];
}
