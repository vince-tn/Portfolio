import { memo, useCallback, useLayoutEffect, useRef } from 'react';
import Screen from './Screen';
import { Stack } from './Icon';
import { tools, web } from '../data/skills';
import useCode from '../lib/useCode';
import './Skills.css';

function Skills({ id, diving }) {
  const stage = useRef(null);
  const hold = useRef(null);
  const words = useRef([]);
  const fall = useCallback((deep) => {
    const shown = Math.max(0, 1 - deep / 0.13);
    for (const el of words.current) {
      el.style.opacity = shown;
      el.style.visibility = shown ? '' : 'hidden';
    }
  }, []);
  useCode(id, stage, { type: 'hole', enter: 'orbit', sky: true, hold: 0.18, fall });

  useLayoutEffect(() => {
    const el = hold.current;
    const watch = new ResizeObserver(() => el.style.setProperty('--tall', `${el.offsetHeight}px`));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  return (
    <Screen id={id} label="Skills" className={`skills${diving ? ' is-diving' : ''}`}>
      <div className="hold" ref={hold}>
        <div className="skills-stage" ref={stage} />
        <h2 ref={(el) => void (words.current[0] = el)}>Skills</h2>
        <dl ref={(el) => void (words.current[1] = el)}>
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
    </Screen>
  );
}

export default memo(Skills);
