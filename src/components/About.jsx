import { memo, useRef } from 'react';
import Screen from './Screen';
import Icon from './Icon';
import useSand from '../lib/useSand';
import './About.css';

const places = [
  ['Letterboxd', 'letterboxd', 'https://letterboxd.com/Vince_tn/'],
  ['Goodreads', 'goodreads', 'https://www.goodreads.com/user/show/193170110-paul-alcantara'],
  ['Spotify', 'spotify', 'https://open.spotify.com/user/21ejj7gjbgpyqvi46nbkjbwdq'],
  ['MyAnimeList', 'myanimelist', 'https://myanimelist.net/profile/Vince_tn']
];

function About({ id, active }) {
  const stage = useRef(null);
  useSand(active, stage, { type: 'portrait', value: '/art/me.webp' });
  return (
    <Screen id={id} active={active} label="About" className="about">
      <div className="about-stage" ref={stage} />
      <div className="about-text">
        <h2>About</h2>
        <p>I&apos;m a full stack developer from the Philippines. I build web apps from the interface to the database, and I run the servers they live on.</p>
        <p>I studied computer engineering at Cavite State University, so I also work with hardware, automation and machine learning.</p>
        <ul className="places">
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
    </Screen>
  );
}

export default memo(About);
