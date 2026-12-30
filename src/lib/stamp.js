import { ramp } from '../data/colours';

export const GLYPHS = '01{}<>/;=+*#$[]';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const pick = (chance, roll) => (chance < 0.74 ? (chance < 0.37 ? '0' : '1') : GLYPHS[2 + ((roll * 13) | 0)]);
export const css = (stops, tone, alpha = 1) => `rgb(${ramp(stops, clamp(tone, 0, 1)).map((v) => Math.round(v * 255)).join(' ')} / ${alpha})`;

function toneOf({ map, box, b, cb }, i, sun) {
  if (!map) return cb[i * 4 + 1] / 255;
  const x = clamp(((b[i * 4] - box.left) / box.width) * map.width, 0, map.width - 1) | 0;
  const y = clamp(((b[i * 4 + 1] - box.top) / box.height) * map.height, 0, map.height - 1) | 0;
  const at = (y * map.width + x) * 4;
  const nx = map.data[at + 2] / 127.5 - 1;
  const ny = map.data[at + 3] / 127.5 - 1;
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const flat = Math.hypot(sun[0], sun[1]) * (Math.hypot(nx, ny) + 1e-4);
  const rim = Math.pow(Math.max(0, (nx * sun[0] + ny * sun[1]) / flat), 5) * clamp((0.4 - nz) / 0.35, 0, 1);
  return cb[i * 4 + 1] / 255 + (Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]) - sun[2]) * 0.8 + rim * 0.4;
}

export function stamp(pen, grid, { stops, sun, back, letter }) {
  const { b, cb, size, kind } = grid;
  pen.font = `700 ${size * 0.92}px 'Martian Mono', monospace`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const marks = [];
  for (let j = 0; j < b.length; j += 4) if (cb[j + 3] > 20 && cb[j] < 128 && (!kind || cb[j + 1] > 14)) marks.push(j);
  if (back) {
    pen.fillStyle = back;
    for (const j of marks) pen.fillRect(b[j] - b[j + 3] * 0.31, b[j + 1] - b[j + 3] * 0.48, b[j + 3] * 0.62, b[j + 3] * 0.96);
  }
  for (const j of marks) {
    pen.fillStyle = css(stops, toneOf(grid, j / 4, sun));
    pen.fillText(letter(j), b[j], b[j + 1]);
  }
}
