import { memo, useCallback, useEffect, useRef, useState } from 'react';
import Screen from './Screen';
import { Stack } from './Icon';
import useSand from '../lib/useSand';
import { ready, warm } from '../lib/grains';
import './Project.css';

function Project({ id, active, near, project }) {
  const { name, logo, shot, shape, text, stack, links } = project;
  const main = links.find(([label]) => /site/i.test(label)) || links[0];
  const stage = useRef(null);
  const image = useRef(null);
  const [clear, setClear] = useState(false);
  const [seen, setSeen] = useState(near);
  const read = useCallback(() => image.current, []);
  const formed = useCallback(() => setClear(true), []);

  useEffect(() => {
    if (near) setSeen(true);
    if (!active) setClear(false);
  }, [near, active]);

  useEffect(() => {
    if (!near || active) return;
    const wait = setTimeout(() => (shot ? image.current && ready(image.current) : warm(`/shapes/${shape}.webp`)), 1300);
    return () => clearTimeout(wait);
  }, [near, active, shot, shape]);

  useSand(active, stage, shot ? { type: 'photo', value: read, push: false } : { type: 'shape', value: shape }, formed);

  return (
    <Screen id={id} active={active} label={name} className="project">
      <a className={`shot${shot ? '' : ' is-shape'}${clear ? ' is-clear' : ''}`} ref={stage} href={main[1]} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
        {shot && (seen || near) && (
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet={`/work/${id}-small.webp`} />
            <img ref={image} src={`/work/${id}.webp`} alt="" decoding="async" />
          </picture>
        )}
      </a>
      <div className="project-text">
        <h2>
          {logo && <img className={`mark mark-${id}`} src={`/logos/${id}.webp`} alt="" />}
          {name}
        </h2>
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
    </Screen>
  );
}

export default memo(Project);
