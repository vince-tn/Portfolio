export const papers = {
  lavender: ['#e3e6ee', '#0d0b26', '#55566f', '#f2f4f9', '#2436c9'],
  white: ['#f6f6f4', '#101014', '#5a5a62', '#ffffff', '#2436c9'],
  sand: ['#eadfcc', '#241708', '#6b5a43', '#f5eee0', '#a33d0c'],
  pink: ['#f0dce4', '#2b0b1c', '#74505f', '#f9eef2', '#b3135e'],
  green: ['#d9e6d8', '#0a2114', '#486151', '#ebf3ea', '#0c6b3c'],
  blue: ['#cfdff2', '#071a33', '#46597a', '#e6eff9', '#1247b8'],
  yellow: ['#f3e6a9', '#262003', '#67602f', '#faf3d0', '#8f4a00'],
  dark: ['#0d0c18', '#eceaf6', '#a4a3bd', '#1c1a2d', '#94a2ff']
};

export const sands = {
  spectral: ['#0d0b26', '#2436c9', '#f2501e', '#ffb48c'],
  gold: ['#3b2207', '#a0641a', '#e2a63a', '#ffe3a6'],
  red: ['#2c0508', '#a30f1f', '#f0402f', '#ffb3a0'],
  green: ['#06200f', '#0f6b3a', '#4fb84f', '#d3f0a0'],
  blue: ['#04122e', '#0f3fae', '#3d9be8', '#bfe6ff'],
  purple: ['#1b0733', '#5a1fb0', '#b14fe0', '#f0c0ff'],
  pink: ['#38061f', '#c01463', '#ff6fa3', '#ffd2df'],
  black: ['#08080c', '#2b2b33', '#6d6d78', '#b9b9c2']
};

const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function ramp({ colour, night }) {
  let stops = sands[colour].map(parse);
  if (night) {
    const [deep, main, warm, pale] = stops;
    stops = [mix(deep, main, 0.6), mix(main, pale, 0.18), warm, mix(pale, [255, 255, 255], 0.35)];
  }
  const table = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = (i / 255) * 3;
    const at = Math.min(2, t | 0);
    const f = Math.max(0, Math.min(1, (t - at - 0.22) / 0.56));
    mix(stops[at], stops[at + 1], f * f * (3 - 2 * f)).forEach((v, c) => {
      table[i * 3 + c] = v;
    });
  }
  return (t, out, at) => {
    const i = Math.max(0, Math.min(255, (t * 255) | 0)) * 3;
    out[at] = table[i];
    out[at + 1] = table[i + 1];
    out[at + 2] = table[i + 2];
  };
}
