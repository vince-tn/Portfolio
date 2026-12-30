import { useEffect, useState } from 'react';
import { logoBox, logoPath } from '../lib/logo';
import './Header.css';

export default function Header({ sections, current, go, lit, dock, docked }) {
  const [top, setTop] = useState(true);

  useEffect(() => {
    const look = () => setTop(scrollY < 12);
    look();
    addEventListener('scroll', look, { passive: true });
    return () => removeEventListener('scroll', look);
  }, []);

  const open = (id) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(id, { record: true, focus: true });
  };
  return (
    <header className={`header${lit ? ' is-lit' : ''}${docked ? ' is-docked' : ''}${top ? ' is-top' : ''}`}>
      <a className="header-logo" href="/" onClick={open('top')} aria-label="Back to the start">
        <svg viewBox={logoBox} aria-hidden="true">
          <path d={logoPath} fillRule="evenodd" />
        </svg>
      </a>
      <div className="header-ask" ref={dock} />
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
