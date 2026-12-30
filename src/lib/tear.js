const calm = matchMedia('(prefers-reduced-motion: reduce)');
const between = (a, b) => a + Math.random() * (b - a);

export function tear(tile, hard = false) {
  const glass = tile?.querySelector('.glass');
  if (calm.matches || !glass || glass.querySelector('.tear')) return;
  const coded = glass.querySelector('.code');
  const full = glass.querySelector('.full');
  const from = !tile.hasAttribute('data-main') && full?.complete ? full : coded;
  if (!from?.complete) return;
  const layer = document.createElement('span');
  layer.className = 'tear';
  const time = hard ? 460 : 340;
  let top = between(4, 20);
  for (let i = 0; i < (hard ? 4 : 3) && top < 92; i++) {
    const high = between(5, hard ? 22 : 15);
    const slice = from.cloneNode();
    slice.className = '';
    slice.style.clipPath = `inset(${top}% 0 ${Math.max(0, 100 - top - high)}% 0)`;
    layer.append(slice);
    const push = () => `translateX(${between(1.5, hard ? 9 : 5) * (Math.random() < 0.5 ? -1 : 1)}%)`;
    slice.animate(
      [0, 0.18, 0.36, 0.55, 0.74, 1].map((offset) => ({ offset, transform: push(), opacity: offset < 1 && Math.random() < 0.72 ? 1 : 0, easing: 'steps(1, end)' })),
      { duration: time, delay: i * 24, fill: 'both' }
    );
    top += high + between(4, 24);
  }
  glass.append(layer);
  setTimeout(() => layer.remove(), time + 110);
}
