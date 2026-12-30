import { useEffect, useState } from 'react';
import { logoBox, logoPath } from '../lib/logo';
import './Header.css';

export default function Header() {
  const [state, setState] = useState('top');

  useEffect(() => {
    let last = scrollY;
    const update = () => {
      const y = scrollY;
      if (y < 24) setState('top');
      else if (y > last) setState('away');
      else if (y < last - 4) setState('shown');
      last = y;
    };
    update();
    addEventListener('scroll', update, { passive: true });
    return () => removeEventListener('scroll', update);
  }, []);

  return (
    <header className={`header is-${state}`}>
      <a className="header-logo" href="#top" aria-label="Back to the top">
        <svg viewBox={logoBox} aria-hidden="true">
          <path d={logoPath} fillRule="evenodd" />
        </svg>
      </a>
      <nav aria-label="Main">
        <a href="#work">Work</a>
        <a href="#about">About</a>
        <a href="#skills">Skills</a>
        <a href="#contact">Contact</a>
        <a href="/Paul-Alcantara-Resume.pdf" target="_blank" rel="noopener">Résumé</a>
      </nav>
    </header>
  );
}
