let tile = '';

function make() {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 240;
  const pen = canvas.getContext('2d');
  const grain = pen.createImageData(320, 240);
  for (let i = 0; i < grain.data.length; i += 4) {
    const v = Math.round(Math.random() ** 1.6 * 7) / 7;
    grain.data.set([v * 216, v * 232, v * 255, 255], i);
  }
  pen.putImageData(grain, 0, 0);
  return `url(${canvas.toDataURL()})`;
}

export function snow(el) {
  if (!el) return;
  const lay = () => {
    tile ||= make();
    el.style.backgroundImage = tile;
  };
  if (tile || document.querySelector('.page.is-ready')) lay();
  else setTimeout(lay, 2500);
}
