export function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sky(space, count) {
  const next = random(21);
  const b = new Float32Array(count * 4);
  const cb = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) {
    const band = i % 3 !== 0;
    const x = next();
    const lean = (next() + next() + next()) / 3 - 0.5;
    const y = band ? 0.82 - x * 0.7 + lean * 0.75 : next();
    const code = next() < 0.12;
    const far = next();
    b.set([x * space.width, (((y % 1) + 1) % 1) * space.height, 8 + far * 26, code ? 8 : 1.5 + far * far * 3.4], i * 4);
    cb.set([code ? 0 : 255, 60 + next() * 195, 0, code ? 110 : 90 + far * 165], i * 4);
  }
  return { b, cb };
}
