import './Steps.css';

export default function Steps({ ids, labels, pages, current, go }) {
  const groups = [['top'], ...pages];
  return (
    <nav className="steps" aria-label="Screens">
      {groups.map((group) => (
        <ol key={group[0]}>
          {group.map((id) => (
            <li key={id}>
              <button type="button" onClick={() => go(id, { focus: true })} aria-label={labels[id]} aria-current={id === current ? 'step' : undefined} title={labels[id]} data-at={ids.indexOf(id)} />
            </li>
          ))}
        </ol>
      ))}
    </nav>
  );
}
