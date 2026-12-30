import { history, skills } from '../data/skills';
import './Skills.css';

const List = ({ rows }) => (
  <dl>
    {rows.map(([name, value]) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);

export default function Skills() {
  return (
    <section id="skills" className="skills">
      <h2>Skills</h2>
      <List rows={skills} />
      <h2>Experience</h2>
      <List rows={history} />
    </section>
  );
}
