import { useEffect, useRef, useState } from 'react';
import { createMoon } from '../lib/moon';
import { startStage } from '../lib/stage';
import { featured } from '../data/projects';
import './Stage.css';

const Sea = () => (
  <div className="sea">
    <div className="glint">
      {[0.62, 0.86, 0.5, 0.34].map((width, i) => (
        <i key={i} style={{ width: `${width * 100}%`, animationDelay: `${i * -1.7}s` }} />
      ))}
    </div>
  </div>
);

const Shot = ({ id }) => <img src={`/shots/${id}.webp`} alt="" width="900" height="900" />;

export default function Stage({ sent }) {
  const root = useRef(null);
  const canvas = useRef(null);
  const [shots, setShots] = useState([{ id: featured[0].id, key: 0 }]);
  const [caption, setCaption] = useState('');
  const stage = useRef(null);

  useEffect(() => {
    let key = 0;
    stage.current = startStage(root.current, (handlers) => createMoon(canvas.current, handlers), {
      setCaption,
      setShot: (id) =>
        setShots((now) => (now[now.length - 1].id === id ? now : [...now.slice(-2), { id, key: ++key }]))
    });
    return () => stage.current.stop();
  }, []);

  useEffect(() => {
    if (sent) stage.current.say('[somewhere, a phone lights up]');
  }, [sent]);

  const drop = (gone) => setShots((now) => (now.length > 1 ? now.filter((shot) => shot.key !== gone) : now));

  return (
    <div className="stage" ref={root} aria-hidden="true">
      <div className="world night">
        <div className="disc" data-disc>
          <div className="float">
            {shots
              .map((shot, i) => (
                <div
                  key={shot.key}
                  className={i < shots.length - 1 ? 'shot leaving' : 'shot'}
                  onAnimationEnd={(e) => e.target.classList.contains('upper') && drop(shot.key)}
                >
                  <div className="half upper"><Shot id={shot.id} /></div>
                  <div className="half lower"><Shot id={shot.id} /></div>
                </div>
              ))
              .reverse()}
          </div>
        </div>
        <canvas ref={canvas} />
        <Sea />
      </div>

      <div className="wipe" data-wipe>
        <div className="world day" data-day>
          <div className="disc" data-disc>
            <div className="sun" />
            <div className="shot portrait" data-portrait>
              <div className="half upper"><img src="/shots/paul.webp" alt="" width="900" height="900" /></div>
              <div className="half lower"><img src="/shots/paul.webp" alt="" width="900" height="900" /></div>
            </div>
          </div>
          <Sea />
        </div>
      </div>

      <div className="grain" />
      <p className="caption" data-ink="caption" data-caption-box>
        {caption && <span>{caption}</span>}
      </p>
    </div>
  );
}
