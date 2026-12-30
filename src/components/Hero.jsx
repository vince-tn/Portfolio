import { useRef } from 'react';
import Screen from './Screen';
import Ask from './Ask';
import useSand from '../lib/useSand';
import './Hero.css';

export default function Hero({ id, active, shape, settings, changed, act }) {
  const stage = useRef(null);
  useSand(active, stage, shape);
  return (
    <Screen id={id} active={active} label="Paul Alcantara" className="hero">
      <div className="hero-stage" ref={stage} />
      <div className="hero-text">
        <h1>Paul Alcantara</h1>
        <p className="role">Full stack developer</p>
        <Ask settings={settings} shape={shape} changed={changed} act={act} />
      </div>
    </Screen>
  );
}
