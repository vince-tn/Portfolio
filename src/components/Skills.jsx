import { memo } from 'react';
import Screen from './Screen';
import { Stack } from './Icon';
import { history, tools, web } from '../data/skills';
import useSand from '../lib/useSand';
import './Skills.css';

function Skills({ id, active }) {
  const first = id === 'skills';
  useSand(active, null, { type: 'dunes', value: first ? 2 : 3 });
  return (
    <Screen id={id} active={active} label={first ? 'Skills' : 'Tools and experience'} className="skills">
      <h2>{first ? 'Skills' : 'Tools'}</h2>
      <dl>
        {(first ? web : tools).map(([name, items]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              <Stack items={items} />
            </dd>
          </div>
        ))}
      </dl>
      {!first && (
        <>
          <h2>Experience</h2>
          <dl className="history">
            {history.map(([name, place]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{place}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </Screen>
  );
}

export default memo(Skills);
