import { memo, useEffect, useLayoutEffect, useRef } from 'react';
import Icon from './Icon';
import { jobs, study } from '../data/skills';
import { papers } from '../data/colours';
import './Room.css';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const [paper, ink, soft, field, accent] = papers.white;
const light = { '--paper': paper, '--ink': ink, '--soft': soft, '--field': field, '--accent': accent };

const places = [
  ['Letterboxd', 'letterboxd', 'https://letterboxd.com/Vince_tn/'],
  ['Goodreads', 'goodreads', 'https://www.goodreads.com/user/show/193170110-paul-alcantara'],
  ['Spotify', 'spotify', 'https://open.spotify.com/user/21ejj7gjbgpyqvi46nbkjbwdq'],
  ['MyAnimeList', 'myanimelist', 'https://myanimelist.net/profile/Vince_tn']
];

function arrive(room) {
  const x = innerWidth * (innerWidth > innerHeight ? 0.62 : 0.5);
  const y = innerHeight * 0.3;
  for (const el of room.querySelectorAll('[data-far]')) {
    const { left, top } = el.getBoundingClientRect();
    if (top > innerHeight * 1.4) continue;
    const far = +el.dataset.far;
    const size = far / (far + 7);
    el.style.transformOrigin = `${x - left}px ${y - top}px`;
    el.animate({ transform: [`scale(${size})`, 'none'] }, { duration: 1500, easing: 'cubic-bezier(0.1, 0.72, 0.16, 1)', fill: 'backwards' });
  }
}

function Room({ ref, open, onLeave }) {
  const was = useRef(false);

  useLayoutEffect(() => {
    const room = ref.current;
    if (open && !was.current) {
      room.scrollTop = 0;
      if (!calm.matches) arrive(room);
      room.focus({ preventScroll: true });
    }
    if (!open && was.current) document.querySelector('.about .tv')?.focus({ preventScroll: true });
    was.current = open;
  }, [open, ref]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onLeave();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open, onLeave]);

  return (
    <div className={`room${open ? ' is-open' : ''}`} ref={ref} style={light} role="region" aria-label="More about me" tabIndex={-1} inert={!open}>
      <div className="room-in">
        <div className="room-lead" data-far="9">
          <h2>I&apos;m a full stack developer from the Philippines.</h2>
          <p>I build web apps from the interface to the database, and I run the servers they live on. I studied computer engineering, so I also work with hardware, automation and machine learning.</p>
        </div>
        <div className="room-set" data-far="4.5">
          <img src="/art/room.webp" alt="" decoding="async" />
          <button className="room-glass" type="button" aria-label="Back through the television" onClick={onLeave} />
        </div>
        <ol className="road">
          {[...jobs, study].map(([title, place, when, note], i) => (
            <li key={place} data-far={5 + i * 3.5}>
              <i aria-hidden="true" style={{ backgroundPositionX: `${(i * 100) / 3}%` }} />
              <div>
                <strong>{title}</strong>
                <span>{place}</span>
                <p>{note}</p>
                <time>{when}</time>
              </div>
            </li>
          ))}
        </ol>
        <ul className="places" data-far="9">
          <li>
            <button className="turn" type="button" onClick={onLeave}>
              Back
            </button>
          </li>
          {places.map(([name, icon, url]) => (
            <li key={name}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                <Icon id={icon} />
                {name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default memo(Room);
