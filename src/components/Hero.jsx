import { useRef, useState } from 'react';
import Screen from './Screen';
import Ask from './Ask';
import Typed from './Typed';
import useCode from '../lib/useCode';
import './Hero.css';

export default function Hero({ id, active, rank, ready, shape, settings, changed, act }) {
  const stage = useRef(null);
  const [line, setLine] = useState(0);
  useCode(active && ready, stage, { ...shape, rank, sun: true, ship: true });
  return (
    <Screen id={id} active={active} label="Paul Alcantara" className="hero">
      <div className="hero-stage" ref={stage} />
      <div className="hero-text">
        <h1 className="name">
          <Typed text="Paul Alcantara" speed={58} play={ready} cursor={line === 0} onDone={() => setLine((now) => Math.max(now, 1))} />
        </h1>
        <p className="role">
          <Typed text="Full stack developer" speed={26} play={line > 0} cursor={line === 1} onDone={() => setLine(2)} />
        </p>
        <Ask active={active} open={line > 1} settings={settings} shape={shape} changed={changed} act={act} />
      </div>
    </Screen>
  );
}
