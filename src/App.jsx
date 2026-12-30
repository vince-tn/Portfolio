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
import useDeck from './lib/useDeck';

const pages = { work: Work, about: About, skills: Skills, contact: Contact };
const labels = { top: 'Paul Alcantara', work: 'Work', about: 'About', skills: 'Skills', contact: 'Contact' };
const logo = { type: 'logo', value: 'logo' };

export default function App() {
  const [settings, setSettings] = useState(defaults);
  const [shape, setShape] = useState(logo);
  const [ready, setReady] = useState(false);
  const backdrop = useRef(null);

  const sections = useMemo(() => settings.order.filter((id) => !settings.hidden.includes(id)), [settings.order, settings.hidden]);
  const ids = useMemo(() => ['top', ...sections], [sections]);
  const { id: current, index, go } = useDeck(ids);
  const changed = settings !== defaults || shape.type !== 'logo';
  const paper = settings.background === 'space' && current === 'about' && ready ? 'white' : settings.background;

  useLayoutEffect(() => {
    const { holder, fit } = code();
    backdrop.current.append(holder);
    fit();
  }, []);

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
    const wait = setTimeout(code().refit, 60);
    return () => clearTimeout(wait);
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
      if (place) go(place, { record: true });
    },
    [go]
  );

  return (
    <>
      <div className="backdrop" ref={backdrop} aria-hidden="true" />
      {!ready && <Loader onDone={() => setReady(true)} />}
      <div className={`page${ready ? ' is-ready' : ''}`} inert={!ready}>
        <Header sections={sections.map((id) => [id, labels[id]])} current={current} go={go} />
        <main className="deck">
          {ids.map((id, at) => {
            const props = { id, active: ready && id === current, near: ready && Math.abs(at - index) <= 1, rank: at };
            const Page = pages[id];
            return Page ? <Page key={id} {...props} /> : <Hero key={id} {...props} ready={ready} shape={shape} settings={settings} changed={changed} act={act} />;
          })}
        </main>
        <Steps ids={ids} labels={labels} current={current} go={go} />
        {changed && current !== 'top' && (
          <button className="undo" type="button" onClick={() => act([{ do: 'reset', value: '' }])}>
            Reset page
          </button>
        )}
      </div>
    </>
  );
}
