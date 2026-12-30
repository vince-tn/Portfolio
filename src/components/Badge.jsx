import { useEffect, useRef } from 'react';
import { tones } from '../data/colours';
import { gather } from '../lib/shaper';
import { pick, stamp } from '../lib/stamp';

const FRAMES = 3;

export default function Badge({ colour }) {
  const sheet = useRef(null);

  useEffect(() => {
    const el = sheet.current;
    let on = true;
    const draw = async () => {
      const [width, height] = [el.parentElement.offsetWidth, el.parentElement.offsetHeight];
      if (width < 20 || height < 20) return;
      const box = { left: width * 0.1, top: height * 0.1, width: width * 0.8, height: height * 0.8 };
      const grid = await gather({ type: 'logo', box }, { width, height }, 900, Math.max(4.6, width / 26)).catch(() => null);
      if (!on || !grid?.box) return;
      const ratio = Math.min(2, devicePixelRatio * 1.25);
      el.width = Math.round(width * ratio);
      el.height = Math.round(height * ratio) * FRAMES;
      const pen = el.getContext('2d');
      pen.scale(ratio, ratio);
      const stops = tones({ colour, paper: 'space' });
      for (let i = 0; i < FRAMES; i++) {
        stamp(pen, grid, { stops, sun: [-0.56, -0.62, 0.55], letter: () => pick(Math.random(), Math.random()) });
        pen.translate(0, el.height / FRAMES / ratio);
      }
    };
    const watch = new ResizeObserver(draw);
    watch.observe(el.parentElement);
    return () => {
      on = false;
      watch.disconnect();
    };
  }, [colour]);

  return <canvas className="tv-logo" ref={sheet} aria-hidden="true" />;
}
