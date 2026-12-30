import { tools, history } from '../data/credits';
import './Skills.css';

const Roll = ({ rows }) => (
  <dl>
    {rows.map(([role, names]) => (
      <div key={role}>
        <dt>{role}</dt>
        <dd>{names}</dd>
      </div>
    ))}
  </dl>
);

export default function Skills() {
  return (
    <section className="skills" data-scene="skills" aria-label="Skills and experience">
      <h2>Made with</h2>
      <Roll rows={tools} />
      <h2>Previously on</h2>
      <Roll rows={history} />
      <p className="skills-note">No moons were permanently harmed in the making of this website.</p>
    </section>
  );
}
