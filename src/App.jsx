import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './App.css';
import Ask from './components/Ask';
import Header from './components/Header';
import Steps from './components/Steps';
import Loader from './components/Loader';
import Hero from './components/Hero';
import Work from './components/Work';
import About from './components/About';
import Skills from './components/Skills';
import Reel from './components/Reel';
import Prime from './components/Prime';
import Contact from './components/Contact';
import { apply, defaults } from './data/controls';
import { codes, papers } from './data/colours';
import { code } from './lib/code';
import useDock from './lib/useDock';
import useScroll from './lib/useScroll';

const pages = { work: Work, about: About, skills: Skills, contact: Contact };
const labels = { top: 'Paul Alcantara', work: 'Work', about: 'About', skills: 'Skills', contact: 'Contact' };
const logo = { type: 'logo', value: 'logo' };
const own = { paul: 'portrait', rabbit: 'rabbit' };
const shapes = { shape: (value) => (value === 'logo' ? logo : { type: own[value] || 'shape', value }), write: (value) => ({ type: 'text', value }), draw: (value) => ({ type: 'path', value }), reset: () => logo };

export default function App() {
  const [settings, setSettings] = useState(defaults);
  const [shape, setShape] = useState(logo);
  const [ready, setReady] = useState(false);
  const [named, setNamed] = useState(false);
  const [room, setRoom] = useState(false);
  const [warm, setWarm] = useState(1);
  const backdrop = useRef(null);
  const deck = useRef(null);
  const { host, home, dock, docked } = useDock();
  const greet = useCallback(() => setNamed(true), []);

  const sections = useMemo(() => settings.order.filter((id) => !settings.hidden.includes(id)), [settings.order, settings.hidden]);
  const ids = useMemo(() => ['top', ...sections], [sections]);
  const { id: current, index, go } = useScroll(ids, ready);
  const changed = settings !== defaults || shape.type !== 'logo';
  const inside = room && ready;
  const paper = settings.background;
  const travel = useCallback((...where) => {
    setRoom(false);
    go(...where);
  }, [go]);

  useLayoutEffect(() => {
    const { holder, prints, watch } = code();
    backdrop.current.append(holder);
    backdrop.current.after(prints);
    prints.className = 'prints';
    watch(deck.current);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('is-loading', !ready);
    if (ready) code().begin();
  }, [ready]);

  useEffect(() => {
    if (!ready || warm > ids.length) return;
    const idle = window.requestIdleCallback || ((run) => setTimeout(run, 60));
    const timer = setTimeout(() => idle(() => setWarm(warm + 1), { timeout: 1200 }), warm === 1 ? 1900 : 350);
    return () => clearTimeout(timer);
  }, [ready, warm, ids]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const glow = codes[settings.colour][3];
    const [back, ink, soft, field, accent = glow] = papers[paper];
    Object.entries({ paper: back, ink, soft, field, accent, glow }).forEach(([key, value]) => root.style.setProperty(`--${key}`, value));
    document.querySelector('meta[name="theme-color"]').content = back;
    root.dataset.paper = paper === 'space' ? 'dark' : 'light';
    code().dress({ paper, colour: settings.colour });
  }, [paper, settings.colour]);

  useEffect(() => {
    const root = document.documentElement;
    for (const key of ['art', 'size', 'text', 'spacing', 'sides']) root.dataset[key] = settings[key];
    code().review(true);
  }, [settings]);

  const act = useCallback(
    (actions) => {
      setSettings((now) => apply(now, actions));
      for (const { do: kind, value } of actions) if (shapes[kind]) setShape(shapes[kind](value));
      const formed = actions.some(({ do: kind }) => ['shape', 'write', 'draw', 'art', 'size'].includes(kind));
      const place = actions.find(({ do: kind }) => kind === 'go')?.value || (formed && 'top');
      if (!place) return;
      setTimeout(() => {
        go(place === 'experience' ? 'about' : place, { record: true });
        setRoom(place === 'experience');
      }, 30);
    },
    [go]
  );

  const page = (id, at) => {
    const Page = pages[id];
    const props = { id, active: ready && id === current && !inside, near: ready && Math.abs(at - index) < warm };
    if (id === 'skills') props.diving = ids[at + 1] === 'about';
    if (id === 'about') Object.assign(props, { inside, onInside: setRoom, lit: paper !== 'space', colour: settings.colour, led: ids[at - 1] === 'skills' });
    return <Page key={id} {...props} />;
  };

  return (
    <>
      <div className="backdrop" ref={backdrop} aria-hidden="true" />
      {!ready && <Loader onDone={() => setReady(true)} />}
      <div className={`page${ready ? ' is-ready' : ''}`} inert={!ready}>
        <Header sections={sections.map((id) => [id, labels[id]])} current={current} go={travel} lit={inside} dock={dock} docked={docked} />
        {createPortal(<Ask open={named} docked={docked} settings={settings} shape={shape} at={inside ? 'experience' : current} act={act} />, host)}
        <main className="deck" ref={deck}>
          {ids.map((id, at) => {
            if (id === 'top') return <Hero key={id} id={id} ready={ready} shape={shape} home={home} onNamed={greet} />;
            if (id === 'about') {
              return (
                <Reel key={id}>
                  {page(id, at)}
                  {ids[at + 1] === 'work' && page('work', at + 1)}
                </Reel>
              );
            }
            return id === 'work' && ids[at - 1] === 'about' ? null : page(id, at);
          })}
        </main>
        {!inside && <Steps ids={ids} labels={labels} current={current} go={go} />}
        <div id="over" />
        {changed && !inside && (
          <button className="undo" type="button" onClick={() => act([{ do: 'reset', value: '' }])}>
            Reset page
          </button>
        )}
      </div>
      {warm > 2 && <Prime />}
    </>
  );
}
