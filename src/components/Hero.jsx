import Art from './Art';
import './Hero.css';

export default function Hero() {
  return (
    <section id="top" className="hero">
      <Art id="logo" first className="hero-art" />
      <div className="hero-text">
        <h1>Paul Alcantara</h1>
        <p>Full stack developer</p>
      </div>
    </section>
  );
}
