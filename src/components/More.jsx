import { memo } from 'react';
import Screen from './Screen';
import Icon from './Icon';
import { others } from '../data/projects';
import useSand from '../lib/useSand';
import './More.css';

function More({ id, active }) {
  useSand(active, null, { type: 'dunes', value: 1 });
  return (
    <Screen id={id} active={active} label="More projects" className="more">
      <h2>More projects</h2>
      <ul>
        {others.map(({ name, year, text, logo, icon, url }) => (
          <li key={name}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              {logo ? <img src={`/logos/${logo}.webp`} alt="" /> : <Icon id={icon} />}
              <span>{name}</span>
              <span>{text}</span>
              <span>{year}</span>
            </a>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

export default memo(More);
