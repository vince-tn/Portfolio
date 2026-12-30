import { useEffect, useRef, useState } from 'react';
import { ink } from '../lib/ink';
import { looks } from '../data/looks';
import './Art.css';

export default function Art({ id, source, first, last, className = '' }) {
  const canvas = useRef(null);
  const frame = useRef(null);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    if (flat) return undefined;
    const engine = ink();
    if (!engine) {
      setFlat(true);
      return undefined;
    }
    return engine.add(canvas.current, frame.current, {
      source: source || `/art/${id}.webp`,
      look: looks[id],
      first,
      last,
      onStop: () => setFlat(true)
    });
  }, [id, source, first, last, flat]);

  return (
    <div className={`art ${className}`} aria-hidden="true">
      {!flat && <canvas ref={canvas} />}
      <div className="art-frame" ref={frame}>
        {flat && <img className={`still-${looks[id].still || 'tall'}`} src={`/art/still/${id}.webp`} alt="" loading={first ? 'eager' : 'lazy'} />}
      </div>
    </div>
  );
}
