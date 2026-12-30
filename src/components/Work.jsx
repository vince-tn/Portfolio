import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Screen from './Screen';
import Typed from './Typed';
import { Stack } from './Icon';
import { featured, others } from '../data/projects';
import { tear } from '../lib/tear';
import useMedia from '../lib/useMedia';
import './Work.css';

const swap = { duration: 480, easing: 'cubic-bezier(0.3, 0.9, 0.25, 1)' };

function Info({ project, live }) {
  const { name, logo, text, stack, links } = project;
  return (
    <div className="info">
      <h3>
        <img className={`mark mark-${logo}`} src={`/logos/${logo}.webp`} alt="" />
        <Typed text={name} speed={16} play={live} cursor />
      </h3>
      <p>{text}</p>
      <Stack items={stack} />
      <p className="links">
        {links.map(([label, url]) => (
          <a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${label}, ${name}`}>
            {label}
          </a>
        ))}
      </p>
    </div>
  );
}

function Work({ id, active, near }) {
  const [slots, setSlots] = useState(() => featured.map((_, i) => i));
  const [loaded, setLoaded] = useState(false);
  const [seen, setSeen] = useState(() => new Set([0]));
  const phone = useMedia('(max-width: 600px)');
  const calm = useMedia('(prefers-reduced-motion: reduce)');
  const wall = useRef(null);
  const before = useRef(null);
  const at = slots.indexOf(0);
  const project = featured[at];

  const tiles = useCallback(() => [...wall.current.querySelectorAll('.tile')], []);
  const pick = useCallback(
    (next) => {
      if (next === at) return;
      before.current = [at, next].map((i) => [i, tiles()[i].getBoundingClientRect()]);
      setSlots((now) => now.map((slot, i) => (i === next ? 0 : i === at ? now[next] : slot)));
      setSeen((now) => (now.has(next) ? now : new Set([...now, next])));
    },
    [at, tiles]
  );

  useLayoutEffect(() => {
    const moved = before.current;
    before.current = null;
    if (!moved || calm) return;
    for (const [i, from] of moved) {
      const el = tiles()[i];
      el.getAnimations().forEach((animation) => animation.cancel());
      const to = el.getBoundingClientRect();
      const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
      el.animate({ transform: [start, 'none'], zIndex: [2, 2] }, swap);
    }
    const timer = setTimeout(() => tear(tiles()[moved[1][0]], true), swap.duration - 60);
    return () => clearTimeout(timer);
  }, [slots, calm, tiles]);

  useEffect(() => {
    if (near) setLoaded(true);
  }, [near]);

  useEffect(() => {
    if (!active) return;
    let next = 0;
    let timer = 0;
    const more = () => {
      setSeen((now) => (now.has(next) ? now : new Set([...now, next])));
      if (++next < featured.length) timer = setTimeout(more, 260);
    };
    timer = setTimeout(more, 500);
    return () => clearTimeout(timer);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    let timers = [0, 1, 2, 3].map((i) => setTimeout(() => tear(tiles()[(i * 7) % featured.length], !i), 120 + i * 130));
    const more = () => {
      const all = tiles();
      tear(Math.random() < 0.3 ? all.find((tile) => tile.getAttribute('aria-current')) : all[Math.floor(Math.random() * all.length)]);
      timers = [setTimeout(more, 1100 + Math.random() * 1900)];
    };
    timers.push(setTimeout(more, 1900));
    return () => timers.forEach(clearTimeout);
  }, [active, tiles]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
      const next = (at + step + featured.length) % featured.length;
      pick(next);
      if (wall.current.contains(document.activeElement)) tiles()[next].focus({ preventScroll: true });
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [active, at, pick, tiles]);

  const press = (i) => (e) => {
    if (i === at || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    pick(i);
  };

  return (
    <Screen id={id} label="Work" className={`work${active ? ' is-clear' : ''}`}>
      <h2 className="only-read">Work</h2>
      <ul className="wall" ref={wall}>
        {featured.map(({ id: name, name: title, links }, i) => (
          <li key={name} className={`slot-${slots[i]}`}>
            <a className="tile" href={links[0][1]} target="_blank" rel="noopener noreferrer" aria-label={i === at ? `Visit ${title}` : title} aria-current={i === at ? 'true' : undefined} onClick={press(i)}>
              {loaded && <img src={`/work/${name}-code.webp`} alt="" decoding="async" />}
              {loaded && seen.has(i) && <img className="full" src={`/work/${name}${phone ? '-small' : ''}.webp`} alt="" decoding="async" />}
              <span className="tag">{title}</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="side">
        <Info project={project} live={active} />
        <div className="also">
          <h3>Smaller projects</h3>
          <ul>
            {others.map(({ name, text, year, url }) => (
              <li key={name}>
                <a href={url} target="_blank" rel="noopener noreferrer" title={`${text}, ${year}`}>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Screen>
  );
}

export default memo(Work);
