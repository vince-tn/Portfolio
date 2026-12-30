import { useEffect, useState } from 'react';
import Television from './Television';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export default function Prime() {
  const [on, setOn] = useState(!calm.matches);

  const [drawn, setDrawn] = useState(false);
  const finish = () => setDrawn(true);

  useEffect(() => {
    const timer = setTimeout(setOn, drawn ? 900 : 6000, false);
    return () => clearTimeout(timer);
  }, [drawn]);

  if (!on) return null;
  return (
    <div className="about prime" aria-hidden="true" inert>
      <div className="set">
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet="/art/night-tall.webp" />
          <img src="/art/night.webp" alt="" fetchPriority="low" onLoad={finish} onError={finish} />
        </picture>
        <Television on />
      </div>
    </div>
  );
}
