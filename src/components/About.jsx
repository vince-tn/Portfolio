import { memo } from 'react';
import Screen from './Screen';
import Feed from './Feed';
import Icon from './Icon';
import { history } from '../data/skills';
import useCode from '../lib/useCode';
import './About.css';

const places = [
  ['Letterboxd', 'letterboxd', 'https://letterboxd.com/Vince_tn/'],
  ['Goodreads', 'goodreads', 'https://www.goodreads.com/user/show/193170110-paul-alcantara'],
  ['Spotify', 'spotify', 'https://open.spotify.com/user/21ejj7gjbgpyqvi46nbkjbwdq'],
  ['MyAnimeList', 'myanimelist', 'https://myanimelist.net/profile/Vince_tn']
];

function About({ id, active, rank }) {
  useCode(active, null, { type: 'none', rank });
  return (
    <Screen id={id} active={active} label="About" className="about">
      <div className="about-stage">
        <Feed on={active} />
      </div>
      <div className="about-text">
        <h2>About</h2>
        <p>I&apos;m a full stack developer from the Philippines. I build web apps from the interface to the database, and I run the servers they live on.</p>
        <p>I studied computer engineering at Cavite State University, so I also work with hardware, automation and machine learning.</p>
        <dl className="history">
          {history.map(([name, place, when]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{place}</dd>
              <dd>{when}</dd>
            </div>
          ))}
        </dl>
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
