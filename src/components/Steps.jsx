import './Steps.css';

export default function Steps({ ids, labels, current, go }) {
  return (
    <nav className="steps" aria-label="Screens">
      <ol>
        {ids.map((id) => (
          <li key={id}>
            <button type="button" onClick={() => go(id, { focus: true })} aria-label={labels[id]} aria-current={id === current ? 'step' : undefined} title={labels[id]} />
          </li>
        ))}
      </ol>
    </nav>
  );
}
