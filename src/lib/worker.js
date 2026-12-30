import { make, satellite, single } from './places';

const jobs = { make, satellite, single };

onmessage = async ({ data: { id, job, args, have } }) => {
  try {
    const made = await jobs[job](...args);
    const move = [];
    if (made?.b) move.push(made.b.buffer, made.cb.buffer);
    if (made?.spots) move.push(...Object.values(made).map(({ buffer }) => buffer));
    if (made?.map) {
      const { key, data } = made.map;
      if (have.includes(key)) made.map = { key };
      else {
        const copy = data.slice();
        made.map = { ...made.map, data: copy };
        move.push(copy.buffer);
      }
    }
    postMessage({ id, made }, move);
  } catch (error) {
    postMessage({ id, failed: String(error) });
  }
};
