import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export default function useDock() {
  const [host] = useState(() => document.createElement('div'));
  const [docked, setDocked] = useState(false);
  const home = useRef(null);
  const dock = useRef(null);

  useLayoutEffect(() => {
    const slot = docked ? dock.current : home.current;
    if (host.parentNode === slot) return;
    if (host.isConnected && slot.moveBefore) {
      slot.moveBefore(host, null);
      return;
    }
    const held = host.contains(document.activeElement) ? document.activeElement : null;
    slot.append(host);
    held?.focus({ preventScroll: true });
  }, [docked, host]);

  useEffect(() => {
    const slot = home.current;
    const watch = new IntersectionObserver(([{ isIntersecting, boundingClientRect }]) => setDocked(!isIntersecting && boundingClientRect.top < innerHeight / 2), { rootMargin: '-24px 0px 0px' });
    watch.observe(slot);
    return () => watch.disconnect();
  }, []);

  return { host, home, dock, docked };
}
