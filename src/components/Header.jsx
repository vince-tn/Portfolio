import { logoBox, logoPath } from '../lib/logo';
import './Header.css';

export default function Header({ sections, section, go }) {
  const open = (id) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(id, { record: true, focus: true });
  };
  return (
    <header className="header">
      <a className={section ? 'header-logo' : 'header-logo is-home'} href="/" onClick={open('top')} aria-label="Back to the start">
        <svg viewBox={logoBox} aria-hidden="true">
          <path d={logoPath} fillRule="evenodd" />
        </svg>
      </a>
      <nav aria-label="Main">
        {sections.map(([id, page, label]) => (
          <a key={id} href={`#${page}`} onClick={open(page)} aria-current={section === id ? 'true' : undefined}>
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
