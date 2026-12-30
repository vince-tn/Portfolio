let tile = '';

export function snow() {
  if (tile) return tile;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  const grain = pen.createImageData(128, 128);
  for (let i = 0; i < grain.data.length; i += 4) {
    const v = Math.random() ** 1.6;
    grain.data.set([v * 214, v * 255, v * 228, 255], i);
  }
  pen.putImageData(grain, 0, 0);
  tile = `url(${canvas.toDataURL()})`;
  return tile;
}
