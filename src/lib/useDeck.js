import { useCallback, useEffect, useRef, useState } from 'react';

const PAUSE = 700;
const typing = (el) => el.closest?.('input, textarea, select, [contenteditable]');

function room(from, stop, direction) {
  for (let el = from; el && el !== stop.parentElement; el = el.parentElement) {
    const extra = el.scrollHeight - el.clientHeight;
    if (extra > 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) {
      if (direction > 0 ? el.scrollTop < extra - 1 : el.scrollTop > 1) return true;
    }
  }
  return false;
}

export default function useDeck(ids) {
  const [id, setId] = useState(() => {
    const wanted = decodeURIComponent(location.hash.slice(1));
    return ids.includes(wanted) ? wanted : ids[0];
  });
  const index = Math.max(0, ids.indexOf(id));
  const latest = useRef({ ids, index });
  latest.current = { ids, index };

  const go = useCallback((next, { record = false, focus = false } = {}) => {
    const all = latest.current.ids;
    if (!all.includes(next)) return;
    const address = next === all[0] ? location.pathname : `#${next}`;
    history[record ? 'pushState' : 'replaceState'](null, '', address);
    setId(next);
    if (focus) requestAnimationFrame(() => document.getElementById(next)?.focus({ preventScroll: true }));
  }, []);

  const step = useCallback(
    (direction) => {
      const { ids: all, index: at } = latest.current;
      const next = all[at + direction];
      if (next) go(next);
      return Boolean(next);
    },
    [go]
  );

  useEffect(() => {
    const screen = () => document.getElementById(latest.current.ids[latest.current.index]);
    const free = (target, direction) => {
      const now = screen();
      return !now || !room(now.contains(target) ? target : now, now, direction);
    };
    let lock = 0;
    let sum = 0;
    let ready = true;
    let last = { at: 0, size: 0 };
    let inside = 0;

    const onWheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const delta = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
      const size = Math.abs(delta);
      const now = performance.now();
      const gap = now - last.at;
      const fresh = gap > 140 || size > last.size * 1.5 + 5 || (size >= 90 && size === last.size);
      last = { at: now, size };
      if (!free(e.target, Math.sign(delta))) {
        inside = now;
        sum = 0;
        return;
      }
      if (now < lock || now - inside < 350) return;
      if (!ready && !fresh) return;
      ready = true;
      sum = gap > 200 ? delta : sum + delta;
      if (Math.abs(sum) < 30) return;
      step(Math.sign(sum));
      sum = 0;
      ready = false;
      lock = now + PAUSE;
    };

    let touch = null;
    const onStart = (e) => {
      const { clientX: x, clientY: y } = e.touches[0];
      touch = e.touches.length > 1 ? null : { x, y, up: free(e.target, 1), down: free(e.target, -1) };
    };
    const onEnd = (e) => {
      if (!touch) return;
      const { clientX, clientY } = e.changedTouches[0];
      const y = touch.y - clientY;
      const x = touch.x - clientX;
      const open = y > 0 ? touch.up : touch.down;
      touch = null;
      if (open && Math.abs(y) > 44 && Math.abs(y) > Math.abs(x) * 1.2) step(Math.sign(y));
    };

    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || typing(e.target)) return;
      const all = latest.current.ids;
      const press = e.key === ' ' && e.target.closest?.('a, button');
      const direction =
        e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey && !press)
          ? 1
          : e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey && !press)
            ? -1
            : 0;
      if (direction) {
        if (!free(e.target, direction)) {
          screen().scrollBy({ top: direction * (e.key.startsWith('Arrow') ? 60 : innerHeight * 0.8) });
        } else if (!e.repeat || performance.now() > lock) {
          step(direction);
          lock = performance.now() + PAUSE;
        }
        e.preventDefault();
      } else if (e.key === 'Home') go(all[0]);
      else if (e.key === 'End') go(all[all.length - 1]);
    };

    const onAddress = () => {
      const wanted = decodeURIComponent(location.hash.slice(1)) || latest.current.ids[0];
      if (latest.current.ids.includes(wanted)) setId(wanted);
    };

    addEventListener('wheel', onWheel, { passive: true });
    addEventListener('touchstart', onStart, { passive: true });
    addEventListener('touchend', onEnd, { passive: true });
    addEventListener('keydown', onKey);
    addEventListener('popstate', onAddress);
    return () => {
      removeEventListener('wheel', onWheel);
      removeEventListener('touchstart', onStart);
      removeEventListener('touchend', onEnd);
      removeEventListener('keydown', onKey);
      removeEventListener('popstate', onAddress);
    };
  }, [go, step]);

  return { id: ids[index], index, go };
}
