import { useEffect, useRef, useState } from 'react';
import { code } from '../lib/code';

const WORD = 'Loading';
const BAR = 16;
const wait = (time) => new Promise((done) => setTimeout(done, time));
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export default function Loader({ onDone }) {
  const [part, setPart] = useState(0.08);
  const [left, setLeft] = useState(WORD.length);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let on = true;
    let skip;
    const hurry = new Promise((go) => (skip = go));
    const again = sessionStorage.getItem('seen');
    const engine = code();
    engine.tunnel();
    const jobs = [document.fonts.load("500 40px 'Martian Mono'"), document.fonts.load("400 16px 'Host Grotesk'"), engine.ready(), document.fonts.ready].map((job) => Promise.resolve(job).catch(() => {}));
    let count = 0;
    jobs.forEach((job) => job.then(() => on && setPart(Math.min(0.94, 0.08 + ++count * 0.22))));
    addEventListener('pointerdown', skip);
    addEventListener('keydown', skip);
    (async () => {
      await Promise.race([Promise.all(jobs), wait(9000)]);
      if (!calm.matches) await Promise.race([wait(again ? 350 : 1500), hurry]);
      if (!on) return;
      setPart(1);
      await wait(calm.matches ? 0 : 160);
      for (let i = WORD.length - 1; i >= 0 && on && !calm.matches; i--) {
        setLeft(i);
        await wait(26);
      }
      if (!on) return;
      try {
        sessionStorage.setItem('seen', '1');
      } finally {
        done.current();
      }
    })();
    return () => {
      on = false;
      removeEventListener('pointerdown', skip);
      removeEventListener('keydown', skip);
    };
  }, []);

  const full = Math.round(part * BAR);
  return (
    <div className="loader hero-text" role="status">
      <p className="name">
        <span className="only-read">Loading</span>
        <span aria-hidden="true">
          {WORD.slice(0, left)}
          <b className="cursor" />
        </span>
      </p>
      <p className="role" aria-hidden="true">
        {left > 0 && (
          <>
            <span className="bar">{'|'.repeat(full)}</span>
            <span className="bar is-left">{'|'.repeat(BAR - full)}</span> {Math.round(part * 100)}%
          </>
        )}
      </p>
    </div>
  );
}
