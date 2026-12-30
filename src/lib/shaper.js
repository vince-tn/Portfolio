const MOST = 16;
const known = new Map();
const waiting = new Map();
let worker = null;
let count = 0;

if (typeof OffscreenCanvas !== 'undefined') {
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data: { id, made, failed } }) => {
      const { done, lost } = waiting.get(id) || {};
      waiting.delete(id);
      if (failed) lost?.(new Error(failed));
      else done?.(made);
    };
    worker.onerror = () => {
      worker = null;
      waiting.forEach(({ lost }) => lost(new Error('Worker stopped')));
      waiting.clear();
    };
  } catch {
    worker = null;
  }
}

const local = async (job, args) => (await import('./places'))[job](...args);

function meet(made) {
  const map = made?.map;
  if (!map) return made;
  if (!map.data) {
    made.map = known.get(map.key);
    if (!made.map) throw new Error('Map missing');
  }
  known.delete(map.key);
  known.set(map.key, made.map);
  if (known.size > MOST) known.delete(known.keys().next().value);
  return made;
}

function ask(job, ...args) {
  if (!worker) return local(job, args);
  return new Promise((done, lost) => {
    waiting.set(++count, { done, lost });
    worker.postMessage({ id: count, job, args, have: [...known.keys()] });
  })
    .then(meet)
    .catch(() => local(job, args));
}

export function gather({ type, value, sit, sink = 1, parts, box: given }, { width, height }, total, glyph) {
  const box = given || { ...parts[0], height: parts[0].height * sink };
  return ask('make', { type, value, sit, box }, { width, height }, total, glyph);
}

export const single = (type, value) => ask('single', type, value);
export const satellite = () => ask('satellite');
