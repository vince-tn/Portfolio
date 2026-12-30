const mouse = matchMedia('(hover: hover) and (pointer: fine)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function tilt(wall) {
  let el = null;
  let box = null;
  let spot = null;
  let frame = 0;

  const lean = () => {
    frame = 0;
    if (!el) return;
    const x = Math.min(1, Math.max(0, (spot[0] - box.left) / box.width)) - 0.5;
    const y = Math.min(1, Math.max(0, (spot[1] - box.top) / box.height)) - 0.5;
    const big = 'main' in el.dataset;
    const most = big ? 7 : 17;
    el.style.transform = `perspective(${Math.round(box.width * 3)}px) rotateX(${(-y * most).toFixed(2)}deg) rotateY(${(x * most).toFixed(2)}deg) scale(${big ? 1.012 : 1.05})`;
  };

  const rest = () => {
    if (el) el.style.transform = '';
    el = null;
  };

  const move = (e) => {
    if (e.pointerType !== 'mouse' || !mouse.matches || calm.matches) return;
    const now = e.target.closest('[data-main], .bank li');
    if (now !== el) {
      rest();
      el = now;
      box = now?.getBoundingClientRect();
    }
    if (!el) return;
    spot = [e.clientX, e.clientY];
    frame ||= requestAnimationFrame(lean);
  };

  wall.addEventListener('pointermove', move);
  wall.addEventListener('pointerleave', rest);
  addEventListener('scroll', rest, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    rest();
    wall.removeEventListener('pointermove', move);
    wall.removeEventListener('pointerleave', rest);
    removeEventListener('scroll', rest);
  };
}
