import { useState } from 'react';
import Stage from './components/Stage';
import Header from './components/Header';
import Intro from './components/Intro';
import Projects from './components/Projects';
import About from './components/About';
import Skills from './components/Skills';
import Footer from './components/Footer';
import './App.css';

export default function App() {
  const [sent, setSent] = useState(false);

  return (
    <>
      <Stage sent={sent} />
      <Header />
      <main>
        <Intro />
        <Projects />
        <div className="dawn" data-scene="dawn" aria-hidden="true" />
        <About />
        <Skills />
      </main>
      <Footer onSent={() => setSent(true)} />
    </>
  );
}
