import { useEffect, useState } from 'react';
import './Feed.css';

const two = (n) => String(n).padStart(2, '0');
const stamp = (now) => `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())} ${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`;

export default function Feed({ on }) {
  const [time, setTime] = useState(() => stamp(new Date()));
  useEffect(() => {
    if (!on) return;
    const next = () => setTime(stamp(new Date()));
    next();
    const timer = setInterval(next, 1000);
    return () => clearInterval(timer);
  }, [on]);

  return (
    <div className={`feed${on ? ' is-on' : ''}`} role="img" aria-label="Paul Alcantara on a security camera">
      <div className="feed-tube" aria-hidden="true">
        <div className="feed-view">
          <img src="/art/cctv.webp" alt="" decoding="async" />
        </div>
        <div className="feed-band" />
        <div className="feed-lines" />
        <p className="feed-label">
          <span>CAM 2</span>
          <span>{time}</span>
        </p>
      </div>
    </div>
  );
}
