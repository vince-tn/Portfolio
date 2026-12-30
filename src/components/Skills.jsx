import { memo, useRef } from 'react';
import Screen from './Screen';
import { Stack } from './Icon';
import { tools, web } from '../data/skills';
import useCode from '../lib/useCode';
import useMedia from '../lib/useMedia';
import './Skills.css';

function Skills({ id, active, rank }) {
  const stage = useRef(null);
  const upright = useMedia('(max-aspect-ratio: 1/1)');
  useCode(active, stage, { type: upright ? 'horizon' : 'planets', rank, sun: true, sink: upright ? 1 : 1.24, sit: 0 });
  return (
    <Screen id={id} active={active} label="Skills" className="skills">
      <div className="skills-text">
        <h2>Skills</h2>
        <dl>
          {[...web, ...tools].map(([name, items]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                <Stack items={items} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="skills-stage" ref={stage} />
    </Screen>
  );
}

export default memo(Skills);
