import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Screen from './Screen';
import Television from './Television';
import Room from './Room';
import { code } from '../lib/code';
import { snow } from '../lib/snow';
import './About.css';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const tall = '(max-aspect-ratio: 5/4)';
const sleep = (time) => new Promise((done) => setTimeout(done, time));

function rush(el, target, time) {
  const outer = el.getBoundingClientRect();
  const { left, top, width, height } = target.getBoundingClientRect();
  const seen = top + height > 0 && top < innerHeight;
  const x = seen ? left + width / 2 : innerWidth / 2;
  const y = seen ? top + height / 2 : innerHeight / 2;
  const size = seen ? Math.max(innerWidth / width, innerHeight / height) * 1.15 : 3;
  el.style.transformOrigin = `${x - outer.left}px ${y - outer.top}px`;
  let frame = 0;
  let start = 0;
  let settle;
  const finished = new Promise((done) => (settle = done));
  const step = (at) => {
    start ||= at;
    const t = Math.min((at - start) / time, 1);
    const k = t ** 2.6;
    el.style.transform = `translate(${(innerWidth / 2 - x) * k}px, ${(innerHeight / 2 - y) * k}px) scale(${size ** k})`;
    if (t < 1) frame = requestAnimationFrame(step);
    else settle();
  };
  frame = requestAnimationFrame(step);
  return {
    finished,
    cancel() {
      cancelAnimationFrame(frame);
      el.style.transform = '';
    }
  };
}

function About({ id, active, near, inside, onInside, lit, colour, led }) {
  const [on, setOn] = useState(false);
  const [open, setOpen] = useState(inside);
  const lead = useRef(null);
  const far = useRef(null);
  const set = useRef(null);
  const glass = useRef(null);
  const flood = useRef(null);
  const room = useRef(null);
  const flying = useRef(false);
  const here = useRef(active);
  here.current = active;

  useLayoutEffect(() => {
    const show = (deep, close, held) => {
      const seen = Math.min(1, close * 1.9) * held;
      far.current.style.transform = close < 1 ? `scale(${1 / (1 + 7 * (1 - close) ** 2)})` : '';
      far.current.style.opacity = Math.max(0.004, seen * seen * (3 - 2 * seen));
      far.current.style.pointerEvents = seen > 0.5 ? '' : 'none';
      lead.current.style.opacity = Math.max(0, close * 4 - 3) * held;
      setOn(deep > 0.03);
    };
    return code().fly({ glass, show });
  }, [led]);

  useLayoutEffect(() => {
    const el = far.current;
    const aim = () => {
      const tv = glass.current.parentElement;
      el.style.transformOrigin = `50% ${set.current.offsetTop + tv.offsetTop + glass.current.offsetTop + glass.current.offsetHeight / 2}px`;
    };
    const watch = new ResizeObserver(aim);
    watch.observe(el);
    watch.observe(set.current);
    return () => watch.disconnect();
  }, []);

  const wash = useCallback((light, before, after) => {
    const el = flood.current;
    el.style.backgroundColor = light ? '#f4f6f9' : '#020406';
    el.classList.add('is-on');
    const whole = before + after;
    const shade = el.animate({ opacity: [0, 1, 1, 0], offset: [0, before / whole, (before + 60) / whole, 1] }, { duration: whole });
    shade.onfinish = () => el.classList.remove('is-on');
  }, []);

  const enter = useCallback(async () => {
    if (flying.current) return;
    if (calm.matches) return onInside(true);
    flying.current = true;
    const from = scrollY;
    const stays = () => here.current && Math.abs(scrollY - from) < 3;
    code().rest(true);
    const flight = rush(set.current, glass.current, 760);
    const words = lead.current.animate({ opacity: [1, 0] }, { duration: 260, fill: 'forwards' });
    await sleep(330);
    if (stays()) {
      wash(true, 400, 620);
      await sleep(410);
    }
    if (stays()) {
      onInside(true);
      await flight.finished;
    } else code().rest(false);
    flight.cancel();
    words.cancel();
    flying.current = false;
  }, [onInside, wash]);

  const leave = useCallback(async () => {
    if (flying.current) return;
    if (calm.matches) return onInside(false);
    flying.current = true;
    const flight = rush(room.current.querySelector('.room-in'), room.current.querySelector('.room-glass'), 700);
    await sleep(270);
    wash(false, 400, 560);
    await sleep(410);
    onInside(false);
    set.current.style.transformOrigin = '50% 30%';
    set.current.animate({ transform: ['scale(0.62)', 'none'] }, { duration: 1100, easing: 'cubic-bezier(0.14, 0.8, 0.24, 1)' });
    await flight.finished;
    flight.cancel();
    flying.current = false;
  }, [onInside, wash]);

  useEffect(() => {
    if (inside) setOpen(true);
    code().rest(inside);
  }, [inside]);

  return (
    <Screen id={id} label="About" className={`about${lit ? ' is-lit' : ''}`}>
      <h2 className="only-read">About</h2>
      <div className="about-stage">
        <p className="about-lead" ref={lead}>
          Just ask{' '}
          <label htmlFor="prompt">
            <img src="/art/hal.webp" alt="" />
            <img src="/art/hal-glow.webp" alt="" />
            HAL 9000
          </label>{' '}
          about me
        </p>
        <div className="far" ref={far}>
          <div className="set" ref={set}>
            {near && (
              <picture>
                <source media={tall} srcSet={`/art/${lit ? 'day' : 'night'}-tall.webp`} />
                <img src={`/art/${lit ? 'day' : 'night'}.webp`} alt="" decoding="async" />
              </picture>
            )}
            <Television on={on && near} onClick={enter} glass={glass} colour={near && colour} />
          </div>
        </div>
      </div>
      {(near || open) &&
        createPortal(
          <>
            <Room ref={room} open={inside} onLeave={leave} />
            <div className="flood" ref={flood} aria-hidden="true">
              <span ref={snow} />
            </div>
          </>,
          document.getElementById('over')
        )}
    </Screen>
  );
}

export default memo(About);
