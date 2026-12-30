import { featured, others } from '../data/projects';
import './Projects.css';

export default function Projects() {
  return (
    <section id="projects" className="projects" aria-label="Work">
      {featured.map((project) => (
        <article key={project.id} className="project" data-shot={project.id} data-caption={project.caption}>
          <div className="project-text">
            <h2>{project.name}</h2>
            <p>{project.text}</p>
            <p className="project-stack">
              {project.stack}. {project.year}.
            </p>
            <p className="project-links">
              {project.site && (
                <a href={project.site} target="_blank" rel="noopener noreferrer">
                  Visit the site
                </a>
              )}
              {project.code && (
                <a href={project.code} target="_blank" rel="noopener noreferrer">
                  Read the code
                </a>
              )}
            </p>
          </div>
        </article>
      ))}

      <div className="others">
        <h2>Also starring</h2>
        <ul>
          {others.map((project) => (
            <li key={project.id}>
              <a
                href={project.site}
                target="_blank"
                rel="noopener noreferrer"
                data-shot={project.id}
                data-caption={project.caption}
              >
                <span className="other-name">{project.name}</span>
                <span className="other-year">{project.year}</span>
                <span className="other-text">{project.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
