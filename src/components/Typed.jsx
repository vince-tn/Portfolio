import { useEffect, useRef, useState } from 'react';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export default function Typed({ text, speed = 40, play = true, cursor = false, onDone }) {
  const [shown, setShown] = useState({ text, count: 0 });
  const done = useRef(onDone);
  done.current = onDone;
  const count = shown.text === text ? shown.count : 0;

  useEffect(() => {
    if (!play) return;
    if (calm.matches) {
      setShown({ text, count: text.length });
      done.current?.();
      return;
    }
    let frame = 0;
    const from = performance.now();
    const step = (at) => {
      const now = Math.min(text.length, Math.floor((at - from) / speed));
      setShown((was) => (was.text === text && was.count === now ? was : { text, count: now }));
      if (now < text.length) frame = requestAnimationFrame(step);
      else done.current?.();
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [text, speed, play]);

  return (
    <span className="typed">
      <span className="only-read">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, count)}
        {cursor && <b className="cursor" />}
        <span className="unwritten">{text.slice(count)}</span>
      </span>
    </span>
  );
}
