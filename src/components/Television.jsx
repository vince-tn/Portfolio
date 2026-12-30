import { snow } from '../lib/snow';
import './Television.css';

export default function Television({ on, label, onClick, glass }) {
  return (
    <button className={`tv${on ? ' is-on' : ''}`} type="button" aria-label={label} onClick={onClick}>
      <span className="tv-glass" ref={glass}>
        <img className="tv-picture" src="/art/tv.webp" alt="" decoding="async" />
        <img className="tv-fault" src="/art/tv.webp" alt="" decoding="async" />
        <span className="tv-snow">
          <span style={{ backgroundImage: snow() }} />
        </span>
      </span>
    </button>
  );
}
