export function landing(id) {
  const mark = document.querySelector(`[data-land="${id}"]`);
  const el = mark?.getClientRects().length ? mark : document.getElementById(id);
  return el ? Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY)) : 0;
}
