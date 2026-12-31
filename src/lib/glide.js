import { stops } from './stops';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');
const PACE = { 'top skills': 1.6, 'skills about': 2.7, 'about work': 1.25 };
const plain = () => calm.matches;
const paced = (key) => !('still' in document.documentElement.dataset) && PACE[key];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export default function glide(ids) {
  let rests = [];
  let frame = 0;
  let last = 0;
  let y = 0;
  let speed = 0;
  let want = 0;
  let way = 0;
  let felt = 0;
  let heard = 0;
  let ebb = Infinity;
  let urge = 0;
  let trail = [];
  let notched = false;
  let latched = false;
  let touring = false;
  let arrived = 0;
  let touched = -Infinity;
  let before = scrollY;
  let held = false;
  let grip = 0;
  let flung = false;
  let frozen = 0;
  let quiet = 0;

  const measure = () => {
    rests = stops(ids());
    return rests;
  };

  const place = (at) => {
    for (let i = 0; i < rests.length; i++) {
      const { id, from, to } = rests[i];
      if (at >= from - 1 && at <= to + 1) return { rest: true, low: at > from + 0.5 ? from : (rests[i - 1]?.to ?? from), high: at < to - 0.5 ? to : (rests[i + 1]?.from ?? to), edge: at <= from + 0.5 || at >= to - 0.5, i };
      const next = rests[i + 1];
      if (next && at > to && at < next.from) {
        const wide = next.from - to;
        return { rest: false, low: to, high: next.from, pace: wide / (paced(`${id} ${next.id}`) || Math.max(0.8, wide / innerHeight / 1.5)), i };
      }
    }
    return { rest: true, low: at, high: at, edge: true, i: 0 };
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    speed = 0;
    touring = false;
  };

  const settle = (here) => {
    const past = way > 0 ? Math.max(y, want) - here.low : here.high - Math.min(y, want);
    const least = notched ? 24 : Math.max(36, innerHeight * 0.045);
    const enough = past > innerHeight * (coarse.matches ? 0.05 : 0.13) || urge > least;
    want = way > 0 === enough ? here.high : here.low;
  };

  const step = (at) => {
    frame = 0;
    const time = Math.min(0.05, (at - last) / 1000 || 0.016);
    last = at;
    if (Math.abs(scrollY - y) > 3) {
      stop();
      return;
    }
    const here = place(y);
    const leaving = here.rest && (want < rests[here.i].from || want > rests[here.i].to);
    const between = leaving ? place(clamp(y + Math.sign(want - y) * 2, 0, rests.at(-1).to)) : here;
    if (!between.rest) {
      const past = way > 0 ? y - between.low : between.high - y;
      if (at - felt > (notched ? 260 : 130) || past > innerHeight * 0.3) settle(between);
    }
    const most = between.rest ? innerHeight * 2.6 : between.pace * (coarse.matches ? 2.2 : 1);
    const left = Math.abs(want - y);
    const goal = Math.sign(want - y) * Math.min(most, left * (between.rest ? 11 : 16), between.rest ? most : Math.sqrt(3.4 * most * left));
    const jolt = between.rest ? Infinity : (most / (goal * speed < 0 ? 0.1 : 0.3)) * time;
    speed += clamp(goal - speed, -jolt, jolt);
    y += speed * time;
    const done = Math.abs(want - y) < 0.7;
    if (done) y = want;
    scrollTo({ top: y, behavior: 'instant' });
    if (!done) {
      frame = requestAnimationFrame(step);
      return;
    }
    speed = 0;
    const end = place(y);
    if (end.rest && end.edge) {
      latched = true;
      arrived = at;
      urge = 0;
      ebb = Infinity;
    } else if (!end.rest) frame = requestAnimationFrame(step);
  };

  const run = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };

  const tour = (goal, done) => {
    if (plain()) return false;
    stop();
    measure();
    sync();
    const from = y;
    const ahead = goal > from;
    const legs = [];
    rests.forEach(({ id, from: top, to }, i) => {
      const next = rests[i + 1];
      if (to > top) legs.push([top, to, clamp(((to - top) / innerHeight) * 0.6, 0.3, 1.4)]);
      if (next) legs.push([to, next.from, (paced(`${id} ${next.id}`) || Math.max(0.8, (next.from - to) / innerHeight / 1.5)) * 0.88]);
    });
    if (!ahead) legs.reverse();
    const marks = [{ at: 0, y: from }];
    for (const [low, high, time] of legs) {
      const a = Math.max(low, Math.min(from, goal));
      const z = Math.min(high, Math.max(from, goal));
      if (z - a < 1) continue;
      marks.push({ at: marks.at(-1).at + time * Math.sqrt((z - a) / (high - low)), y: ahead ? z : a });
    }
    if (marks.length < 2) return false;
    const rate = (i) => (marks[i + 1].y - marks[i].y) / (marks[i + 1].at - marks[i].at);
    marks.forEach((mark, i) => (mark.speed = i && marks[i + 1] ? Math.sign(goal - from) * Math.min(Math.abs(rate(i - 1)), Math.abs(rate(i))) * 0.5 : 0));
    touring = true;
    let time = 0;
    let i = 0;
    last = performance.now();
    const fly = (at) => {
      if (Math.abs(scrollY - y) > innerHeight * 0.2) return stop();
      time += clamp((at - last) / 1000, 0, 0.05);
      last = at;
      while (i < marks.length - 2 && time > marks[i + 1].at) i++;
      const [a, b] = [marks[i], marks[i + 1]];
      const long = b.at - a.at;
      const t = Math.min(1, (time - a.at) / long);
      y = a.y * (1 + 2 * t) * (1 - t) ** 2 + long * a.speed * t * (1 - t) ** 2 + b.y * t * t * (3 - 2 * t) - long * b.speed * t * t * (1 - t);
      if (t === 1 && i === marks.length - 2) y = goal;
      want = y;
      scrollTo({ top: y, behavior: 'instant' });
      if (y !== goal) {
        frame = requestAnimationFrame(fly);
        return;
      }
      stop();
      done?.();
    };
    frame = requestAnimationFrame(fly);
    return true;
  };

  const near = (at) => rests.flatMap(({ from, to }) => [from, to]).find((mark) => Math.abs(mark - at) < 1 + 1 / devicePixelRatio) ?? at;

  const sync = () => {
    if (frame) return;
    y = want = near(scrollY);
    speed = 0;
  };

  const sum = (from, to) => trail.reduce((all, [at, force]) => (at > from && at <= to ? all + force : all), 0);

  const push = (by, now) => {
    urge += Math.abs(by);
    const turned = Math.sign(by) !== way;
    way = Math.sign(by);
    if (turned) want = y;
    const { low, high, rest } = place(y);
    const leash = innerHeight * (rest ? 0.7 : 0.45);
    want = clamp(clamp(want + by, y - leash, y + leash), low, high);
    felt = now;
    if (Math.abs(want - y) > 0.5) run();
  };

  const onWheel = (e) => {
    if (e.ctrlKey || e.defaultPrevented || plain()) return;
    const inside = e.target.closest?.('.room, textarea, .talk');
    if (inside && inside.scrollHeight > inside.clientHeight + 1) return;
    if (document.querySelector('.room.is-open') || !document.querySelector('.page.is-ready')) {
      e.preventDefault();
      return;
    }
    if (touring) stop();
    if (!frame) measure();
    sync();
    const here = place(y);
    const across = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    const beside = (i) => ['about', 'work'].includes(rests[i]?.id);
    if (across && !beside(here.i)) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? innerHeight : 1;
    const by = clamp((across ? e.deltaX : e.deltaY) * unit, -170, 170);
    if (!by) return;
    const now = performance.now();
    const force = Math.abs(by);
    const gap = now - heard;
    const turned = Math.sign(by) !== way;
    heard = now;
    notched = e.deltaMode === 1 || (Math.abs(e.wheelDeltaY) >= 120 && e.wheelDeltaY % 120 === 0);
    if (turned || gap > 1600) urge = 0;
    if (turned || gap > 120) {
      trail = [];
      ebb = 0;
    }
    trail.push([now, force]);
    while (now - trail[0][0] > 760) trail.shift();
    if (latched && here.rest && here.edge && !turned) {
      const recent = sum(now - 100, now);
      const older = sum(now - 720, now - 420);
      const since = now - arrived;
      const pushed = recent > Math.max(8, ebb * 1.4 + 8);
      const steady = since > 600 && now - trail[0][0] > 700 && older > 24 && sum(now - 300, now) > older * 0.88;
      if (!(notched ? since > 380 : pushed || steady || (since > 2200 && recent > Math.max(10, ebb * 1.25)))) {
        ebb = Math.min(ebb, Math.max(recent, 1));
        return;
      }
      latched = false;
      push(way * Math.max(force, Math.min(recent, 120)), now);
      return;
    }
    latched = false;
    push(by, now);
  };

  const onKey = (e) => {
    touched = performance.now();
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || plain()) return;
    const space = e.key === ' ';
    const small = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    const large = { PageDown: 1, PageUp: -1 }[e.key] || (space && (e.shiftKey ? -1 : 1));
    if (!small && !large) return;
    if (e.target.closest?.(space ? 'input, textarea, select, button, a, .room' : 'input, textarea, select, .room')) return;
    if (document.querySelector('.room.is-open') || !document.querySelector('.page.is-ready')) return;
    e.preventDefault();
    if (touring) stop();
    if (e.repeat && frame) return;
    if (!frame) measure();
    sync();
    const { low, high, rest } = place(y);
    way = small || large;
    const inside = rest && (way > 0 ? rests.some(({ to }) => to === high) && high - y > 1 && place(y + 2).rest : place(y - 2).rest && y - low > 1);
    want = inside ? clamp(y + way * innerHeight * (small ? 0.14 : 0.85), low, high) : way > 0 ? high : low;
    felt = 0;
    latched = false;
    if (want !== y) run();
  };

  const onEnd = () => {
    if (coarse.matches) return rest();
    if (frame || plain() || performance.now() - touched > 4000) return;
    measure();
    sync();
    const here = place(y);
    if (here.rest) return;
    felt = 0;
    run();
  };

  const onScroll = () => {
    if (frozen) {
      before = scrollY;
      return;
    }
    const was = before;
    if (!frame && scrollY !== before) way = Math.sign(scrollY - before);
    before = scrollY;
    if (!coarse.matches || frame) return;
    if (flung) land(was);
    clearTimeout(quiet);
    quiet = setTimeout(rest, 160);
  };

  const onPress = () => {
    touched = performance.now();
    stop();
  };

  const rest = () => {
    clearTimeout(quiet);
    if (held || frame || frozen) return;
    flung = false;
    if (plain() || document.querySelector('.room.is-open')) return;
    measure();
    sync();
    const here = place(y);
    if (rests[here.i]?.id !== 'about') return;
    if (here.rest) {
      const { from, to } = rests[here.i];
      if (way > 0 ? y < to : y > from) scrollTo({ top: way > 0 ? to : from, behavior: 'instant' });
      return;
    }
    settle(here);
    run();
  };

  const thaw = () => {
    cancelAnimationFrame(frozen);
    frozen = 0;
    document.documentElement.style.overflow = '';
  };

  const freeze = (top) => {
    let left = 9;
    const pin = () => {
      if (Math.abs(scrollY - top) > 0.5) scrollTo({ top, behavior: 'instant' });
      if (left--) frozen = requestAnimationFrame(pin);
      else {
        thaw();
        rest();
      }
    };
    document.documentElement.style.overflow = 'hidden';
    pin();
  };

  const land = (was) => {
    const room = rests.find(({ id }) => id === 'about');
    if (!room || room.to - room.from < 8) return;
    const down = way > 0 && grip < room.from - 10 && was < room.to && scrollY >= room.from && scrollY < room.to + innerWidth * 0.6;
    const up = way < 0 && grip > room.to + 10 && was > room.from && scrollY <= room.to && scrollY > room.from - innerWidth * 0.6;
    if (!down && !up) return;
    flung = false;
    before = down ? room.from : room.to;
    freeze(before);
  };

  const onTouch = ({ touches }) => {
    const holding = touches.length > 0;
    if (holding && !held) grip = scrollY;
    flung = !holding && Math.abs(scrollY - grip) > 10;
    held = holding;
    if (frozen) thaw();
    onPress();
    if (flung) measure();
    clearTimeout(quiet);
    if (!held) quiet = setTimeout(rest, 160);
  };

  addEventListener('wheel', onWheel, { passive: false });
  addEventListener('keydown', onKey);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('scrollend', onEnd);
  for (const kind of ['touchstart', 'touchend', 'touchcancel']) addEventListener(kind, onTouch, { passive: true });
  addEventListener('pointerdown', onPress, { passive: true });
  return {
    stop,
    tour,
    end() {
      stop();
      removeEventListener('wheel', onWheel);
      removeEventListener('keydown', onKey);
      removeEventListener('scroll', onScroll);
      removeEventListener('scrollend', onEnd);
      clearTimeout(quiet);
      thaw();
      for (const kind of ['touchstart', 'touchend', 'touchcancel']) removeEventListener(kind, onTouch);
      removeEventListener('pointerdown', onPress);
    }
  };
}
