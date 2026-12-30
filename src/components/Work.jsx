import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Screen from './Screen';
import Typed from './Typed';
import { Stack } from './Icon';
import { featured, others } from '../data/projects';
import { snow } from '../lib/snow';
import { tear } from '../lib/tear';
import { tilt } from '../lib/tilt';
import useMedia from '../lib/useMedia';
import './Work.css';

const banks = [
  ['left', [0, 1, 2, 3, null, 4]],
  ['right', [5, 6, 7, 8, 9, null]]
];
const sleep = (time) => new Promise((done) => setTimeout(done, time));
const longest = featured.reduce((a, b) => (b.text.length > a.text.length ? b : a));
const kept = new Map();

function fetched(src) {
  if (!kept.has(src)) {
    const image = new Image();
    image.src = src;
    kept.set(src, image);
  }
  return kept.get(src);
}

function Info({ project, live }) {
  const { name, logo, text, stack, links } = project;
  return (
    <>
      <div className="title">
        <img className="mark" src={`/logos/${logo}.webp`} alt="" />
        <h3>
          <Typed text={name} speed={16} play={live} cursor />
        </h3>
      </div>
      <div className="info">
        <div>
          <p>{text}</p>
          <Stack items={stack} />
        </div>
        <div className="info-size" aria-hidden="true">
          <p>{longest.text}</p>
          <Stack items={longest.stack} />
        </div>
      </div>
      <p className="links">
        {links.map(([label, url]) => (
          <a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${label}, ${name}`}>
            {label}
          </a>
        ))}
      </p>
    </>
  );
}

function Work({ id, active, near }) {
  const [at, setAt] = useState(0);
  const [frames, setFrames] = useState([0]);
  const [lit, setLit] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [seen, setSeen] = useState(() => new Set([0]));
  const phone = useMedia('(max-width: 600px)');
  const calm = useMedia('(prefers-reduced-motion: reduce)');
  const wall = useRef(null);
  const reel = useRef(null);
  const wanted = useRef(0);
  const project = featured[at];
  const large = useCallback((i) => `/work/${featured[i].id}${phone ? '-small' : ''}.webp`, [phone]);

  const main = useCallback(() => wall.current.querySelector('[data-main]'), []);
  const tiles = useCallback(() => [...wall.current.querySelectorAll('.bank button')], []);
  const see = useCallback((i) => setSeen((now) => (now.has(i) ? now : new Set([...now, i]))), []);

  const pick = useCallback(
    async (next) => {
      if (next === wanted.current) return;
      wanted.current = next;
      setAt(next);
      see(next);
      tear(main(), true);
      await Promise.race([
        fetched(large(next))
          .decode()
          .catch(() => {}),
        sleep(700)
      ]);
      if (wanted.current === next) setFrames((now) => [now.at(-1), next]);
    },
    [large, main, see]
  );

  useLayoutEffect(() => {
    if (frames.length < 2) return;
    const [before, after] = reel.current.children;
    if (calm || !before || !after) {
      setFrames((now) => now.slice(-1));
      return;
    }
    for (const el of [before, after]) el.getAnimations().forEach((animation) => animation.cancel());
    const roll = { duration: 380, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'both' };
    before.animate({ transform: ['none', 'translateY(-104%)'] }, roll);
    const turn = after.animate({ transform: ['translateY(104%)', 'translateY(-3.5%)', 'none'], offset: [0, 0.72, 1] }, roll);
    turn.onfinish = () => {
      setFrames((now) => (now === frames ? now.slice(-1) : now));
      tear(main());
    };
    return () => {
      turn.onfinish = null;
    };
  }, [frames, calm, main]);

  useEffect(() => tilt(wall.current), []);

  useEffect(() => {
    if (near) setLoaded(true);
  }, [near]);

  useEffect(() => {
    if (active) setLit(true);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    let next = 0;
    let timer = 0;
    const more = () => {
      see(next);
      fetched(large(next));
      if (++next < featured.length) timer = setTimeout(more, 260);
    };
    timer = setTimeout(more, 900);
    return () => clearTimeout(timer);
  }, [active, see, large]);

  useEffect(() => {
    if (!active) return;
    let timer = 0;
    const more = () => {
      const all = tiles();
      tear(Math.random() < 0.25 ? main() : all[Math.floor(Math.random() * all.length)]);
      timer = setTimeout(more, 1100 + Math.random() * 1900);
    };
    timer = setTimeout(more, 1900);
    return () => clearTimeout(timer);
  }, [active, tiles, main]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select')) return;
      const next = (at + step + featured.length) % featured.length;
      pick(next);
      if (tiles().includes(document.activeElement)) tiles()[next].focus({ preventScroll: true });
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [active, at, pick, tiles]);

  return (
    <Screen id={id} label="Work" className={`work${active ? ' is-clear' : ''}`}>
      <h2 className="only-read">Work</h2>
      <div className={`wall${lit ? ' is-lit' : ''}`} ref={wall}>
        <a className="set-main" data-main href={project.links[0][1]} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${project.name}`}>
          <span className="halo" aria-hidden="true">
            {loaded && frames.map((i) => <img key={i} src={`/work/${featured[i].id}-glow.webp`} alt="" />)}
          </span>
          <span className="glass">
            {loaded && <img className="code" src={`/work/${project.id}-code.webp`} alt="" decoding="async" />}
            <span className="roll" ref={reel}>
              {loaded && frames.map((i) => <img key={i} src={large(i)} alt="" decoding={frames.length > 1 ? 'sync' : 'async'} />)}
            </span>
          </span>
          <span className="case" />
        </a>
        {banks.map(([side, all]) => (
          <ul className={`bank bank-${side}`} key={side}>
            {all.map((i, slot) =>
              i === null ? (
                <li key="spare" className="spare" aria-hidden="true" style={{ '--n': slot * 2 + 1 }}>
                  <span className="glass">
                    <span className="static">
                      <span ref={snow} />
                    </span>
                  </span>
                  <span className="case" />
                </li>
              ) : (
                <li key={i} style={{ '--n': (i * 7) % 10 }}>
                  <button type="button" aria-pressed={i === at} aria-label={featured[i].name} title={featured[i].name} onClick={() => pick(i)}>
                    <span className="glass">
                      {loaded && <img className="code" src={`/work/${featured[i].id}-code.webp`} alt="" decoding="async" />}
                      {loaded && seen.has(i) && <img className="full" src={`/work/${featured[i].id}-small.webp`} alt="" decoding="async" />}
                    </span>
                    <span className="case">
                      <span>{featured[i].short}</span>
                    </span>
                  </button>
                </li>
              )
            )}
          </ul>
        ))}
      </div>
      <div className="below">
        <Info project={project} live={active} />
        <div className="also">
          <h3>Other projects</h3>
          <ul>
            {others.map(({ name, text, year, url }) => (
              <li key={name}>
                <a href={url} target="_blank" rel="noopener noreferrer" title={[text, year].filter(Boolean).join(', ')}>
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
