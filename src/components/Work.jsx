import Art from './Art';
import { featured, others } from '../data/projects';
import './Work.css';

const Links = ({ site, code, name }) => (
  <p className="links">
    {site && (
      <a href={site} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${name}`}>
        Visit site
      </a>
    )}
    {code && (
      <a href={code} target="_blank" rel="noopener noreferrer" aria-label={`Code for ${name}`}>
        View code
      </a>
    )}
  </p>
);

export default function Work() {
  return (
    <section id="work" className="work">
      <h2>Work</h2>
      <div className="pieces">
        {featured.map(({ id, art, name, text, stack, site, code }) => (
          <article key={id} className={`piece piece-${art}`}>
            <a className="piece-art" href={site || code} target="_blank" rel="noopener noreferrer" tabIndex="-1" aria-hidden="true">
              <Art id={art} />
            </a>
            <div className="piece-text">
              <h3>{name}</h3>
              <p>{text}</p>
              <p className="stack">{stack}</p>
              <Links site={site} code={code} name={name} />
            </div>
          </article>
        ))}
      </div>
      <h3 className="more-title">More projects</h3>
      <ul className="more">
        {others.map(({ name, year, text, url }) => (
          <li key={name}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <span>{name}</span>
              <span>{text}</span>
              <span>{year}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
