import { logoBox, logoPath } from '../lib/logo';
import Ask from './Ask';
import './Header.css';

export default function Header({ sections, current, go, lit, ask }) {
  const open = (id) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(id, { record: true, focus: true });
  };
  return (
    <header className={lit ? 'header is-lit' : 'header'}>
      <a className="header-logo" href="/" onClick={open('top')} aria-label="Back to the start">
        <svg viewBox={logoBox} aria-hidden="true">
          <path d={logoPath} fillRule="evenodd" />
        </svg>
      </a>
      <Ask {...ask} />
      <nav aria-label="Main">
        {sections.map(([id, label]) => (
          <a key={id} href={`#${id}`} onClick={open(id)} aria-current={current === id ? 'true' : undefined}>
            {label}
          </a>
        ))}
        <a href="/Paul-Alcantara-Resume.pdf" target="_blank" rel="noopener">
          Résumé
        </a>
      </nav>
    </header>
  );
}
