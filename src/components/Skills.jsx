import { memo, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import Screen from './Screen';
import { Stack } from './Icon';
import { tools, web } from '../data/skills';
import { tall } from '../lib/tall';
import useCode from '../lib/useCode';
import './Skills.css';

function Skills({ id, diving }) {
  const stage = useRef(null);
  const hold = useRef(null);
  const list = useRef(null);
  const rows = useRef({ line: 0, tall: 0, all: [] });
  const fall = useCallback((deep) => {
    const shown = Math.max(0, 1 - deep / 0.13);
    list.current.style.opacity = shown;
    list.current.style.visibility = shown ? '' : 'hidden';
  }, []);
  const paint = useCallback(() => {
    const { line, tall: high, all } = rows.current;
    const floor = scrollY + high - line;
    for (const row of all) {
      const k = line ? Math.min(1, Math.max(0, (floor - row.top) / row.height)) : 1;
      const seen = Math.round(k * k * 25) / 25;
      if (row.seen === seen) continue;
      row.seen = seen;
      row.el.style.opacity = seen;
    }
  }, []);
  const peek = useCallback((line) => {
    const from = hold.current.getBoundingClientRect().top;
    const top = hold.current.parentElement.getBoundingClientRect().top + scrollY;
    rows.current.line = line;
    rows.current.tall = tall();
    rows.current.all = [...list.current.children].map((el, i) => {
      const box = el.getBoundingClientRect();
      return { el, top: top + box.top - from, height: box.height, seen: rows.current.all[i]?.seen };
    });
    paint();
  }, [paint]);
  useCode(id, stage, { type: 'hole', enter: 'orbit', sky: true, hold: 0.18, fall, peek });

  useEffect(() => {
    addEventListener('scroll', paint, { passive: true });
    return () => removeEventListener('scroll', paint);
  }, [paint]);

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
        <h2 className="only-read">Skills</h2>
        <dl ref={list}>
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
