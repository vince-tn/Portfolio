import { logoPath, logoBox } from '../lib/logo';
import './Header.css';

export default function Header() {
  return (
    <header className="header">
      <a className="header-logo" href="#top" aria-label="Back to the top" data-ink="mark">
        <svg viewBox={logoBox} aria-hidden="true">
          <path d={logoPath} fillRule="evenodd" />
        </svg>
      </a>
      <nav aria-label="Main" data-ink="nav">
        <a href="#projects">Work</a>
        <a href="#about">About</a>
        <a href="#contacts">Contact</a>
        <a href="/Paul-Alcantara-Resume.pdf" target="_blank" rel="noopener">Résumé</a>
      </nav>
    </header>
  );
}
