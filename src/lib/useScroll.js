import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import glide from './glide';
import { landing } from './landing';
import { mark, stops } from './stops';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const asked = () => decodeURIComponent(location.hash.slice(1));

export default function useScroll(ids, ready) {
  const [id, setId] = useState(() => (ids.includes(asked()) ? asked() : ids[0]));
  const latest = useRef({ ids });
  latest.current.ids = ids;
  const aim = useRef(null);
  const ride = useRef(null);

  const move = useCallback((next, behavior) => {
    ride.current?.stop();
    const top = next === latest.current.ids[0] ? 0 : landing(next);
    aim.current = behavior === 'smooth' && Math.abs(top - scrollY) > 2 ? { next, top } : null;
    scrollTo({ top, behavior: calm.matches ? 'instant' : behavior });
    setId(next);
  }, []);

  const go = useCallback(
    (next, { record = false, focus = false } = {}) => {
      if (!latest.current.ids.includes(next)) return;
      history[record ? 'pushState' : 'replaceState'](null, '', next === latest.current.ids[0] ? location.pathname : `#${next}`);
      if (next !== 'contact' || !ride.current?.tour(landing(next))) move(next, 'smooth');
      if (focus) document.getElementById(next).focus({ preventScroll: true });
    },
    [move]
  );

  useLayoutEffect(() => {
    history.scrollRestoration = 'manual';
    if (!ready) move(latest.current.ids.includes(asked()) ? asked() : latest.current.ids[0], 'instant');
  }, [ready, move]);

  useEffect(() => {
    if (!ready) return;
    let tops = [];
    let end = 0;
    let note = 0;
    const measure = () => {
      tops = latest.current.ids.map((name) => [name, landing(name)]);
      end = document.documentElement.scrollHeight;
      mark(stops(latest.current.ids));
    };
    const look = () => {
      if (aim.current && Math.abs(aim.current.top - scrollY) > 2) return;
      aim.current = null;
      const line = scrollY + innerHeight * 0.45;
      const last = scrollY + innerHeight > end - 4;
      const now = last ? tops.at(-1)[0] : (tops.findLast?.(([, top]) => top <= line) ?? [...tops].reverse().find(([, top]) => top <= line) ?? tops[0])[0];
      setId(now);
      clearTimeout(note);
      note = setTimeout(() => {
        const address = now === latest.current.ids[0] ? location.pathname : `#${now}`;
        if (asked() !== (now === latest.current.ids[0] ? '' : now)) history.replaceState(null, '', address);
      }, 200);
    };
    const free = () => {
      aim.current = null;
    };
    const onAddress = () => {
      const next = asked() || latest.current.ids[0];
      if (latest.current.ids.includes(next)) move(next, 'smooth');
    };
    const watch = new ResizeObserver(() => {
      measure();
      look();
    });
    watch.observe(document.querySelector('.deck'));
    watch.observe(document.documentElement);
    measure();
    addEventListener('scroll', look, { passive: true });
    for (const kind of ['wheel', 'touchstart', 'keydown']) addEventListener(kind, free, { passive: true });
    addEventListener('scrollend', free);
    addEventListener('popstate', onAddress);
    return () => {
      watch.disconnect();
      clearTimeout(note);
      removeEventListener('scroll', look);
      for (const kind of ['wheel', 'touchstart', 'keydown']) removeEventListener(kind, free);
      removeEventListener('scrollend', free);
      removeEventListener('popstate', onAddress);
    };
  }, [ready, ids, move]);

  useEffect(() => {
    if (!ready) return;
    ride.current = glide(() => latest.current.ids);
    document.documentElement.classList.add('has-stops');
    return () => {
      ride.current.end();
      ride.current = null;
      document.documentElement.classList.remove('has-stops');
    };
  }, [ready]);

  const current = ids.includes(id) ? id : ids[0];
  return useMemo(() => ({ id: current, index: ids.indexOf(current), go }), [current, ids, go]);
}
