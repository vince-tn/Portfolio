import { blank, spread, TALL, WIDE } from './spread';

const SHARP = 2;
const BOLD = 1.5;

function copy(el, area) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(area.width * SHARP);
  canvas.height = Math.ceil(area.height * SHARP);
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  const range = document.createRange();
  const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const { data, parentElement } = texts.currentNode;
    const { color, fontFamily, fontSize, fontWeight } = getComputedStyle(parentElement);
    pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    pen.fillStyle = color;
    for (let i = 0; i < data.length; i++) {
      if (!data[i].trim()) continue;
      range.setStart(texts.currentNode, i);
      range.setEnd(texts.currentNode, i + 1);
      const box = range.getBoundingClientRect();
      const { width, fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText(data[i]);
      const stretch = (box.width / width) * SHARP;
      pen.setTransform(stretch, 0, 0, SHARP, (box.left - area.left) * SHARP, (box.top - area.top + (box.height * up) / (up + down)) * SHARP);
      pen.fillText(data[i], 0, 0);
    }
  }
  return pen.getImageData(0, 0, canvas.width, canvas.height);
}

export default function ink(el, space, count, down) {
  const area = el.getBoundingClientRect();
  const { width, height, data } = copy(el, area);
  let size = 2;
  let marks;
  do {
    marks = [];
    const across = size * WIDE * SHARP;
    const tall = size * TALL * SHARP;
    for (let y = tall / 2; y < height; y += tall) {
      for (let x = across / 2; x < width; x += across) {
        const at = ((y | 0) * width + (x | 0)) * 4;
        if (data[at + 3] > 100) marks.push([x / SHARP, y / SHARP, at]);
      }
    }
    size *= 1.12;
  } while (marks.length > count * 0.6);
  if (!marks.length) return null;
  const out = blank(space, count, size);
  spread(out, marks.map(([x, y, at]) => [x, y, (i) => {
    out.b.set([area.left + x, area.top + y - down, 0, size * BOLD], i * 4);
    out.cb.set([data[at], data[at + 1], data[at + 2], 255], i * 4);
  }]), count);
  return { ...out, map: null, box: null, size };
}
