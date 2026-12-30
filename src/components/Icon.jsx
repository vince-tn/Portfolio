import { icons } from '../data/skills';

export default function Icon({ id }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`/icons.svg#${id}`} />
    </svg>
  );
}

export const Stack = ({ items }) => (
  <ul className="stack">
    {items.map((name) => (
      <li key={name}>
        <Icon id={icons[name]} />
        {name}
      </li>
    ))}
  </ul>
);
