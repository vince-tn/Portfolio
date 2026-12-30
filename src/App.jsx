import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import Header from './components/Header';
import Steps from './components/Steps';
import Loader from './components/Loader';
import Hero from './components/Hero';
import Work from './components/Work';
import About from './components/About';
import Skills from './components/Skills';
import Contact from './components/Contact';
import { apply, defaults } from './data/controls';
import { papers } from './data/colours';
import { code } from './lib/code';
import useScroll from './lib/useScroll';

const pages = { work: Work, about: About, skills: Skills, contact: Contact };
const labels = { top: 'Paul Alcantara', work: 'Work', about: 'About', skills: 'Skills', contact: 'Contact' };
const logo = { type: 'logo', value: 'logo' };

export default function App() {
  const [settings, setSettings] = useState(defaults);
  const [shape, setShape] = useState(logo);
  const [ready, setReady] = useState(false);
  const [room, setRoom] = useState(false);
  const [warm, setWarm] = useState(1);
  const backdrop = useRef(null);
  const deck = useRef(null);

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
    const [back, ink, soft, field, accent] = papers[paper];
    Object.entries({ paper: back, ink, soft, field, accent }).forEach(([key, value]) => root.style.setProperty(`--${key}`, value));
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
      for (const { do: kind, value } of actions) {
        if (kind === 'shape') setShape(value === 'logo' ? logo : { type: 'shape', value });
        if (kind === 'write') setShape({ type: 'text', value });
        if (kind === 'draw') setShape({ type: 'path', value });
        if (kind === 'reset') setShape(logo);
      }
      const place = actions.find(({ do: kind }) => kind === 'go')?.value;
      if (!place) return;
      setTimeout(() => {
        go(place === 'experience' ? 'about' : place, { record: true });
        setRoom(place === 'experience');
      }, 30);
    },
    [go]
  );

  return (
    <>
      <div className="backdrop" ref={backdrop} aria-hidden="true" />
      {!ready && <Loader onDone={() => setReady(true)} />}
      <div className={`page${ready ? ' is-ready' : ''}`} inert={!ready}>
        <Header sections={sections.map((id) => [id, labels[id]])} current={current} go={travel} lit={inside} />
        <main className="deck" ref={deck}>
          {ids.map((id, at) => {
            const props = { id, active: ready && id === current, near: ready && (at === index || Math.abs(at - index) < warm) };
            if (id === 'about') Object.assign(props, { inside, onInside: setRoom, lit: settings.background !== 'space' });
            const Page = pages[id];
            return Page ? <Page key={id} {...props} /> : <Hero key={id} {...props} ready={ready} shape={shape} settings={settings} changed={changed} act={act} />;
          })}
        </main>
        {!inside && <Steps ids={ids} labels={labels} current={current} go={go} />}
        <div id="over" />
        {changed && !inside && current !== 'top' && (
          <button className="undo" type="button" onClick={() => act([{ do: 'reset', value: '' }])}>
            Reset page
          </button>
        )}
      </div>
    </>
  );
}
