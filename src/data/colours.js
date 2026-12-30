export const papers = {
  space: ['#020504', '#f3fff8', '#9dbbab', '#0c1813', '#46f594'],
  white: ['#f4f7f5', '#06110b', '#4d6156', '#ffffff', '#0a7a41'],
  lavender: ['#e3e6ee', '#0d0b26', '#55566f', '#f2f4f9', '#2436c9'],
  beige: ['#eadfcc', '#241708', '#6b5a43', '#f5eee0', '#a33d0c'],
  pink: ['#f0dce4', '#2b0b1c', '#74505f', '#f9eef2', '#b3135e'],
  green: ['#d9e6d8', '#0a2114', '#486151', '#ebf3ea', '#0c6b3c'],
  blue: ['#cfdff2', '#071a33', '#46597a', '#e6eff9', '#1247b8'],
  yellow: ['#f3e6a9', '#262003', '#67602f', '#faf3d0', '#8f4a00']
};

export const codes = {
  matrix: ['#06301b', '#12a354', '#5dffa6'],
  gold: ['#3a2305', '#c07a14', '#ffd76a'],
  red: ['#3d060a', '#d0202a', '#ff8d7a'],
  blue: ['#07224d', '#1f7fe0', '#86d2ff'],
  purple: ['#260a4a', '#8036dc', '#d59cff'],
  pink: ['#430b29', '#dd2f7f', '#ff9ec6'],
  white: ['#1c2420', '#7d8a83', '#dfe8e3']
};

export const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function tones({ colour, paper }) {
  const back = parse(papers[paper][0]);
  const ink = parse(papers[paper][1]);
  const [deep, main, bright] = codes[colour].map(parse);
  if (paper === 'space') return [mix(back, deep, 0.75), main, bright, [1, 1, 1]];
  return [mix(ink, deep, 0.35), mix(deep, main, 0.62), mix(main, back, 0.35), mix(back, main, 0.12)];
}

const ease = (a, b, t) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export function ramp(stops, t) {
  let c = mix(stops[0], stops[1], ease(0, 0.36, t));
  c = mix(c, stops[2], ease(0.3, 0.7, t));
  return mix(c, stops[3], ease(0.66, 0.98, t));
}
