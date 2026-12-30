import { Children, useEffect, useLayoutEffect, useRef } from 'react';
import { landing } from '../lib/landing';
import './Reel.css';

export default function Reel({ children }) {
  const reel = useRef(null);
  const track = useRef(null);
  const screens = Children.toArray(children);
  const wide = screens.length > 1;

  useLayoutEffect(() => {
    if (!wide) return;
    const el = reel.current;
    const strip = track.current;
    if (CSS.supports('animation-timeline', 'view()')) {
      el.classList.add('is-driven');
      return () => el.classList.remove('is-driven');
    }
    let span = [0, 1];
    const move = () => {
      const p = Math.min(1, Math.max(0, (scrollY - span[0]) / (span[1] - span[0])));
      strip.style.transform = `translate3d(${-50 * p}%, 0, 0)`;
    };
    const measure = () => {
      const [first, last] = [landing('pan'), landing('work')];
      span = [first, Math.max(first + 1, last)];
      move();
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    watch.observe(document.documentElement);
    addEventListener('scroll', move, { passive: true });
    return () => {
      watch.disconnect();
      removeEventListener('scroll', move);
      strip.style.transform = '';
    };
  }, [wide]);

  useEffect(() => {
    const el = reel.current;
    const onFocus = ({ target }) => {
      const id = target.closest('.screen')?.id;
      if (!id || target.id === id || !target.matches(':focus-visible')) return;
      const top = landing(id);
      if (Math.abs(top - scrollY) > innerHeight * 0.3 && (id !== 'work' || scrollY < top)) scrollTo({ top, behavior: 'instant' });
    };
    el.addEventListener('focusin', onFocus);
    return () => el.removeEventListener('focusin', onFocus);
  }, []);

  return (
    <div className={`reel${wide ? ' is-wide' : ''}`} ref={reel}>
      <i className="mark-about" data-land="about" />
      {wide && <i className="mark-pan" data-land="pan" />}
      {wide && <i className="mark-work" data-land="work" />}
      <div className="reel-hold">
        <div className="reel-track" ref={track}>
          {screens}
        </div>
      </div>
    </div>
  );
}
