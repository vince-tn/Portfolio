import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header';
import Steps from './components/Steps';
import Hero from './components/Hero';
import Project from './components/Project';
import More from './components/More';
import About from './components/About';
import Skills from './components/Skills';
import Contact from './components/Contact';
import { featured } from './data/projects';
import { apply, defaults } from './data/controls';
import { papers } from './data/colours';
import { sand } from './lib/sand';
import useDeck from './lib/useDeck';
import './App.css';

const pages = {
  work: [...featured.map(({ id }) => id), 'more'],
  about: ['about'],
  skills: ['skills', 'tools'],
  contact: ['contact']
};

const labels = {
  top: 'Paul Alcantara',
  more: 'More projects',
  about: 'About',
  skills: 'Skills',
  tools: 'Tools and experience',
  contact: 'Contact',
  ...Object.fromEntries(featured.map(({ id, name }) => [id, name]))
};

export default function App() {
  const [settings, setSettings] = useState(defaults);
  const [shape, setShape] = useState({ type: 'logo', value: '/art/logo.webp', shade: -0.16 });
  const backdrop = useRef(null);

  const sections = useMemo(() => settings.order.filter((id) => !settings.hidden.includes(id)), [settings.order, settings.hidden]);
  const ids = useMemo(() => ['top', ...sections.flatMap((id) => pages[id])], [sections]);
  const { id: current, index, go } = useDeck(ids);
  const section = sections.find((id) => pages[id].includes(current));
  const changed = settings !== defaults || shape.type !== 'logo';

  useLayoutEffect(() => {
    const { holder, fit } = sand();
    backdrop.current.append(holder);
    fit();
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const [paper, ink, soft, field, accent] = papers[settings.background];
    Object.entries({ paper, ink, soft, field, accent }).forEach(([key, value]) => root.style.setProperty(`--${key}`, value));
    document.querySelector('meta[name="theme-color"]').content = paper;
    for (const key of ['art', 'size', 'text', 'spacing', 'sides', 'background']) root.dataset[key] = settings[key];
  }, [settings]);

  useEffect(() => {
    const { dress, refit } = sand();
    dress({ night: settings.background === 'dark', colour: settings.sand });
    const wait = setTimeout(refit, 60);
    return () => clearTimeout(wait);
  }, [settings]);

  const act = useCallback(
    (actions) => {
      setSettings((now) => apply(now, actions));
      for (const { do: kind, value } of actions) {
        if (kind === 'shape') setShape(value === 'logo' ? { type: 'logo', value: '/art/logo.webp', shade: -0.16 } : { type: 'shape', value });
        if (kind === 'write') setShape({ type: 'text', value });
        if (kind === 'draw') setShape({ type: 'path', value });
        if (kind === 'reset') setShape({ type: 'logo', value: '/art/logo.webp', shade: -0.16 });
      }
      const place = actions.find(({ do: kind }) => kind === 'go')?.value;
      if (place) go(place === 'top' ? 'top' : pages[place][0], { record: true });
    },
    [go]
  );

  const screen = (id) => {
    const at = ids.indexOf(id);
    const props = { id, active: id === current, near: at >= 0 && Math.abs(at - index) <= 1 };
    if (id === 'top') return <Hero key={id} {...props} shape={shape} settings={settings} changed={changed} act={act} />;
    if (id === 'more') return <More key={id} {...props} />;
    if (id === 'about') return <About key={id} {...props} />;
    if (id === 'skills' || id === 'tools') return <Skills key={id} {...props} />;
    if (id === 'contact') return <Contact key={id} {...props} />;
    return <Project key={id} {...props} project={featured.find((project) => project.id === id)} />;
  };

  return (
    <>
      <div className="sand" ref={backdrop} aria-hidden="true" />
      <Header sections={sections.map((id) => [id, pages[id][0], labels[id] || 'Work'])} section={section} go={go} />
      <main className="deck">{ids.map(screen)}</main>
      <Steps ids={ids} labels={labels} pages={sections.map((id) => pages[id])} current={current} go={go} />
      {changed && current !== 'top' && (
        <button className="undo" type="button" onClick={() => act([{ do: 'reset', value: '' }])}>
          Reset page
        </button>
      )}
    </>
  );
}
