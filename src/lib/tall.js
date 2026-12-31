const coarse = matchMedia('(pointer: coarse)');
let ruler = null;

export function tall() {
  if (!coarse.matches) return innerHeight;
  if (!ruler) {
    ruler = document.createElement('i');
    ruler.className = 'ruler';
    ruler.setAttribute('aria-hidden', 'true');
    document.body.append(ruler);
  }
  return ruler.offsetHeight || innerHeight;
}
