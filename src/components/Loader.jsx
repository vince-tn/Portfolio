import { useEffect, useRef, useState } from 'react';
import { code } from '../lib/code';
import './Loader.css';

const BAR = 20;
const wait = (time) => new Promise((done) => setTimeout(done, time));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const seen = (value) => {
  try {
    if (value) sessionStorage.setItem('seen', value);
    return sessionStorage.getItem('seen');
  } catch {
    return null;
  }
};

export default function Loader({ onDone }) {
  const [full, setFull] = useState(0);
  const text = useRef(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let on = true;
    let at = 0;
    let ready = 0;
    let all = false;
    let pace = calm.matches ? BAR : seen() ? 3 : 1;
    const engine = code();
    engine.hold();
    const jobs = [document.fonts.load("400 40px 'Martian Mono'"), document.fonts.load("400 40px 'Special Elite'"), document.fonts.load("400 16px 'Host Grotesk'"), engine.ready(), document.fonts.ready].map((job) => Promise.resolve(job).catch(() => {}));
    jobs.forEach((job) => job.then(() => ready++));
    Promise.race([Promise.all(jobs), wait(9000)]).then(() => (all = true));
    const finish = async () => {
      await wait(calm.matches ? 0 : 200);
      if (!on) return;
      if (!engine.boot(text.current) && !calm.matches) await text.current.animate({ opacity: [1, 0] }, { duration: 220, fill: 'forwards' }).finished;
      if (!on) return;
      seen('1');
      done.current();
    };
    const timer = setInterval(() => {
      const most = all ? BAR : Math.floor(BAR * (0.1 + ready * 0.2));
      if (at >= most) return;
      at = Math.min(most, at + pace);
      setFull(at);
      if (at < BAR) return;
      clearInterval(timer);
      finish();
    }, 55);
    const hurry = () => (pace = 5);
    addEventListener('pointerdown', hurry);
    addEventListener('keydown', hurry);
    return () => {
      on = false;
      clearInterval(timer);
      removeEventListener('pointerdown', hurry);
      removeEventListener('keydown', hurry);
    };
  }, []);

  return (
    <div className="loader" role="status">
      <div ref={text}>
        <p>
          Loading...
          <b className="cursor" />
        </p>
        <p aria-hidden="true">
          [<span className="done">{'#'.repeat(full)}</span>
          <span className="left">{'.'.repeat(BAR - full)}</span>]{`${(full * 100) / BAR}%`.padStart(5)}
        </p>
      </div>
    </div>
  );
}
