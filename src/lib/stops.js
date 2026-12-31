import { landing } from './landing';
import { tall } from './tall';

export function stops(ids) {
  const high = tall();
  const end = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const rests = ids
    .map((id) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const from = Math.round(Math.min(end, id === ids[0] ? 0 : landing(id)));
      const own = el.querySelector(':scope > .hold') || el;
      const pan = id === 'about' && document.querySelector('[data-land="pan"]')?.getClientRects().length ? landing('pan') - from : 0;
      const extra = Math.max(own.offsetHeight - high, pan);
      return { id, from, to: Math.round(Math.min(end, from + (extra > 6 ? extra : 0))) };
    })
    .filter(Boolean)
    .sort((a, b) => a.from - b.from);
  if (rests.length) rests.at(-1).to = end;
  return rests;
}
