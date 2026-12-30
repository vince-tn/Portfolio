import { useRef, useState } from 'react';
import Screen from './Screen';
import Typed from './Typed';
import useCode from '../lib/useCode';
import './Hero.css';

export default function Hero({ id, ready, shape, home, onNamed }) {
  const stage = useRef(null);
  const side = useRef(null);
  const [line, setLine] = useState(0);
  useCode(id, stage, { ...shape, star: 'rim', craft: side, hold: 0.06 });
  const named = () => {
    setLine(2);
    onNamed();
  };
  return (
    <Screen id={id} label="Paul Alcantara" className="hero">
      <div className="hero-side" ref={side} />
      <div className="hero-stage" ref={stage} />
      <div className="hero-text">
        <h1 className="name">
          <Typed text="Paul Alcantara" speed={58} play={ready} cursor={line === 0} onDone={() => setLine((now) => Math.max(now, 1))} />
        </h1>
        <p className="role">
          <Typed text="Full stack developer" speed={26} play={line > 0} cursor={line === 1} onDone={named} />
        </p>
        <div className="hero-ask" ref={home} />
      </div>
    </Screen>
  );
}
