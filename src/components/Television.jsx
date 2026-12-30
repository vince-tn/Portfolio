import Badge from './Badge';
import { snow } from '../lib/snow';
import './Television.css';

const words = (
  <span>
    More about
    <br />
    me
    <b className="cursor" />
  </span>
);

export default function Television({ on, onClick, glass, colour }) {
  return (
    <button className={`tv${on ? ' is-on' : ''}`} type="button" aria-label="More about me" onClick={onClick}>
      <span className="tv-glass" ref={glass}>
        {colour && <Badge colour={colour} />}
        <img className="tv-picture" src="/art/tv.webp" alt="" decoding="async" />
        <img className="tv-fault" src="/art/tv.webp" alt="" decoding="async" />
        <span className="tv-words" aria-hidden="true">
          <span>{words}</span>
          <span>{words}</span>
          <span>{words}</span>
        </span>
        <span className="tv-call" aria-hidden="true">
          <b>Click here</b>
          <b>Tap here</b>
        </span>
        <span className="tv-snow">
          <span ref={snow} />
        </span>
      </span>
    </button>
  );
}
