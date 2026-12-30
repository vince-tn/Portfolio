import { landing } from './landing';

export function stops(ids) {
  const tall = innerHeight;
  const end = Math.max(0, document.documentElement.scrollHeight - tall);
  const rests = ids
    .map((id) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const from = Math.round(Math.min(end, id === ids[0] ? 0 : landing(id)));
      const extra = (el.querySelector(':scope > .hold') || el).offsetHeight - tall;
      return { id, from, to: Math.round(Math.min(end, from + (extra > 6 ? extra : 0))) };
    })
    .filter(Boolean)
    .sort((a, b) => a.from - b.from);
  if (rests.length) rests.at(-1).to = end;
  return rests;
}

let layer = null;

export function mark(rests) {
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'stops';
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
  }
  layer.replaceChildren(
    ...rests.flatMap(({ from, to }) =>
      (to > from ? [from, to] : [from]).map((top, i) => {
        const el = document.createElement('i');
        el.style.top = `${top}px`;
        el.style.height = `${i || to === from ? 1 : to - from + innerHeight}px`;
        return el;
      })
    )
  );
}
