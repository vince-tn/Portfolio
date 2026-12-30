const clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

const OUCH = {
  1: '[clean cut]',
  2: '[moon, again]',
  4: '“It grows back.”',
  6: '“That one had a family.”',
  9: '“You could also scroll down.”',
  13: '[the moon has requested a lawyer]',
  20: '“Hire this person already.”'
};

export function startStage(root, makeMoon, { setCaption, setShot }) {
  let lastY = 0;
  const pick = (selector) => document.querySelector(selector);
  const discs = [...root.querySelectorAll('[data-disc]')];
  const seas = [...root.querySelectorAll('.glint')];
  const canvas = root.querySelector('canvas');
  const wipe = root.querySelector('[data-wipe]');
  const day = root.querySelector('[data-day]');
  const night = root.querySelector('.night');
  const portrait = root.querySelector('[data-portrait]');
  const captionBox = root.querySelector('[data-caption-box]');
  const header = pick('.header');
  const title = pick('.intro-text');
  const inks = [...document.querySelectorAll('[data-ink]')];
  const theme = pick('meta[name="theme-color"]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const projects = [...document.querySelectorAll('.project')];
  const rows = [...document.querySelectorAll('.others a')];
  const moved = new AbortController();
  const on = (target, type, fn, options = {}) =>
    target.addEventListener(type, fn, { signal: moved.signal, ...options });

  let w = 0;
  let h = 0;
  let small = false;
  let marks = {};
  let path = [];
  let queued = 0;
  let cuts = 0;
  let line = '';
  let shot = projects[0].dataset.shot;
  let waiting = 0;
  let hovered = null;
  let said = '';
  let spoken = '';
  let isDay = false;
  let ready = false;
  const loaded = new Map();

  const load = (id) => {
    if (!loaded.has(id)) {
      const img = new Image();
      img.src = `/shots/${id}.webp`;
      loaded.set(id, img.decode().catch(() => {}));
    }
    return loaded.get(id);
  };

  const show = (id) => {
    if (id === shot) return;
    shot = id;
    clearTimeout(waiting);
    waiting = setTimeout(() => load(id).then(() => shot === id && setShot(id)), 70);
  };

  const caption = (text) => {
    if (text === said) return;
    said = text;
    setCaption(text);
  };

  const moon = makeMoon({
    onCut() {
      cuts++;
      if (OUCH[cuts]) line = OUCH[cuts];
      request();
    },
    onReady() {
      ready = true;
      line = matchMedia('(pointer: coarse)').matches ? '“Go on. Swipe the moon.”' : '“Go on. Drag across the moon.”';
      request();
    }
  });

  const measure = () => {
    w = document.documentElement.clientWidth;
    h = root.clientHeight;
    small = w < 900 && w / innerHeight <= 1.2;
    const top = (el) => el.getBoundingClientRect().top + scrollY;
    const scene = (name) => pick(`[data-scene="${name}"]`);
    const middle = (el) => top(el) + el.offsetHeight / 2;

    marks = {
      projects: projects.map((el) => ({ el, text: el.firstElementChild, y: middle(el) })),
      rows: rows.map((el) => ({ el, y: middle(el) })),
      others: top(pick('.others')),
      dawn: top(scene('dawn')),
      about: top(scene('about')),
      aboutEnd: top(scene('about')) + scene('about').offsetHeight,
      skills: top(scene('skills')),
      contacts: top(scene('contacts')),
      end: document.documentElement.scrollHeight - h
    };

    const roof = Math.max(h * 0.1, 62);
    const logo = small ? Math.min(w * 0.88, h * 0.44) : Math.min(h * 0.9 - roof, w * 0.48);
    const hero = small
      ? { x: w * 0.53, y: h * 0.09 + logo * 0.36, d: logo * 0.71 }
      : { x: w * 0.72, y: roof + logo * 0.36, d: logo * 0.71 };
    const work = small
      ? { x: w / 2, y: h * 0.275, d: Math.min(w * 0.74, h * 0.38) }
      : { x: w - Math.min(h * 0.76, w * 0.44) * 0.5 - w * 0.06, y: h * 0.47, d: Math.min(h * 0.76, w * 0.44) };
    const middleMoon = { x: w / 2, y: h * 0.45, d: Math.min(h * 0.74, w * 0.84) };
    const me = small
      ? { x: w / 2, y: h * 0.29, d: Math.min(w * 0.7, h * 0.38) }
      : { x: w * 0.27, y: h * 0.47, d: Math.min(h * 0.66, w * 0.36) };
    const sunSize = Math.min(h * 1.05, w * (small ? 1.25 : 0.72));
    const under = { x: w / 2, y: h * 1.02 + sunSize / 2, d: sunSize };
    const first = marks.projects[0].y - h / 2;
    const aboutAt = marks.about + (marks.aboutEnd - marks.about - h) / 2;

    path = [
      { at: 0, ...hero },
      { at: first * 0.92, ...work },
      ...(small
        ? [
            { at: marks.others - h * 0.75, ...work },
            { at: marks.others - h * 0.2, ...work, y: -h * 0.4 },
            { at: marks.dawn - h * 0.75, ...middleMoon, y: -h * 0.5 },
            { at: marks.dawn - h * 0.05, ...middleMoon }
          ]
        : [
            { at: marks.dawn - h * 0.6, ...work },
            { at: marks.dawn + h * 0.05, ...middleMoon }
          ]),
      { at: marks.dawn + h * 0.62, ...middleMoon },
      { at: small ? marks.about : aboutAt - h * 0.12, ...me },
      ...(small
        ? [{ at: marks.about + h * 0.8, ...me, y: me.y - h * 0.8, flat: true },
            { at: marks.about + h * 0.8 + 1, ...under }]
        : [{ at: Math.max(aboutAt + h * 0.2, marks.aboutEnd - h * 0.9), ...me }]),
      { at: marks.skills + h * 0.1, ...under },
      { at: marks.end, x: w * (small ? 0.5 : 0.74), y: h * 0.8, d: sunSize }
    ];

    const reach = (w + h) / (2 * Math.SQRT2) + 4;
    marks.reach = reach;
    const side = reach * 2;
    Object.assign(wipe.style, {
      width: `${side}px`,
      height: `${side}px`,
      left: `${(w - side) / 2}px`,
      top: `${(h - side) / 2}px`
    });
    Object.assign(day.style, {
      width: `${w}px`,
      height: `${h}px`,
      left: `${(side - w) / 2}px`,
      top: `${(side - h) / 2}px`
    });
    for (const el of discs) el.style.width = el.style.height = `${hero.d}px`;
    marks.hero = hero;
    marks.first = first;
    marks.inks = inks.map((el) => {
      const spot = el.dataset.ink;
      const [x, y] = spot === 'mark' ? [44, 44] : spot === 'nav' ? [w - 120, 40] : [w / 2, h * 0.92];
      return { el, s: (x - w / 2 - (y - h / 2)) * Math.SQRT1_2 };
    });
    moon.place(w, h, hero.x, hero.y, hero.d / 2);
    update();
  };

  const locate = (y) => {
    let i = 0;
    while (i < path.length - 2 && y > path[i + 1].at) i++;
    const a = path[i];
    const b = path[i + 1];
    const part = clamp((y - a.at) / Math.max(1, b.at - a.at));
    const t = b.flat ? part : smooth(part);
    return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), d: mix(a.d, b.d, t) };
  };

  const update = () => {
    queued = 0;
    const y = scrollY;
    const { hero, first, reach } = marks;
    if (Math.abs(y - lastY) > 6 || y < 80) {
      header.classList.toggle('is-away', y > 80 && y > lastY);
      header.classList.toggle('is-top', y < h * 0.5);
      lastY = y;
    }
    const now = locate(y);
    const scale = now.d / hero.d;
    const place = `translate3d(${now.x - hero.d / 2}px, ${now.y - hero.d / 2}px, 0) scale(${scale})`;
    for (const el of discs) el.style.transform = place;
    for (const el of seas) el.style.transform = `translate3d(${now.x - 50}px, 0, 0) scale(${now.d / 100}, 1)`;

    const leaving = clamp(y / first);
    const opened = clamp((leaving - 0.12) / 0.62);
    const inHero = opened < 1;
    canvas.style.visibility = inHero ? 'visible' : 'hidden';
    if (inHero) {
      canvas.style.transform = `translate3d(${now.x - hero.x * scale}px, ${now.y - hero.y * scale}px, 0) scale(${scale})`;
      moon.open(opened);
    }
    discs[0].style.opacity = Math.max(ready ? 0.004 : 0, clamp((leaving - 0.08) / 0.1));

    const q = clamp((y - (marks.dawn - h * 0.02)) / (h * 0.66));
    const k = mix(-reach - 8, reach, q);
    const nearDawn = ready && y > first * 0.5;
    wipe.style.visibility = nearDawn ? 'visible' : 'hidden';
    night.style.visibility = q < 1 ? 'visible' : 'hidden';
    if (nearDawn) {
      wipe.style.transform = `rotate(-45deg) translateX(${k - reach}px)`;
      day.style.transform = `translateX(${reach - k}px) rotate(45deg)`;
    }
    for (const { el, s } of marks.inks) el.classList.toggle('is-day', k > s);
    if (isDay !== q > 0.85) {
      isDay = q > 0.85;
      theme?.setAttribute('content', isDay ? '#eda52b' : '#0a1a33');
    }
    const gone = small ? marks.about + h * 0.6 : marks.aboutEnd - h * 0.75;
    portrait.style.opacity = 1 - clamp((y - gone) / (h * (small ? 0.18 : 0.35)));
    if (y < h) title.style.opacity = 1 - clamp((y / h - 0.22) / 0.25);

    const mid = y + h / 2;
    let near = null;
    let best = Infinity;
    for (const item of marks.projects) {
      const gap = Math.abs(item.y - mid);
      if (gap < best) {
        best = gap;
        near = item;
      }
      if (gap < h) item.text.style.opacity = 1 - clamp((gap / h - 0.26) / 0.24);
    }

    const inRows = mid > marks.others;
    if (inRows && !small) {
      best = Infinity;
      for (const item of marks.rows) {
        const gap = Math.abs(item.y - mid);
        if (gap < best) {
          best = gap;
          near = item;
        }
      }
      if (hovered) near = { el: hovered };
    }

    seas[0].style.opacity = small && inRows && y < marks.dawn - h * 0.4 ? 0 : 1;
    seas[1].style.opacity = y > marks.about + h * 0.1 ? 0 : 1;

    const past = y > marks.dawn - h * (small ? 0.9 : 0.55);
    show(past ? 'moon' : near.el.dataset.shot);
    for (const { el } of marks.rows) el.classList.toggle('is-lit', inRows && !small && !past && el === near.el);

    let text = '';
    if (y < h * 0.3) text = line;
    else if (past) text = y < marks.dawn + h * 0.1 ? '' : y < marks.dawn + h * 0.75 ? '[sunrise, all at once]' : '';
    else if (leaving > 0.6 && !(small && (inRows || h < 700))) text = near.el.dataset.caption;
    if (y > marks.end - 60) text = spoken;
    caption(text);
    const captionX = small || y < h * 0.3 || past ? w / 2 : now.x;
    captionBox.style.transform = `translateX(${captionX - w / 2}px)`;
  };

  function request() {
    if (!queued) queued = requestAnimationFrame(update);
  }

  let grab = null;
  const hero = pick('.intro');
  on(hero, 'pointerdown', (e) => {
    if (e.button || e.target.closest('a')) return;
    grab = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  on(window, 'pointermove', (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    grab.on = true;
    if (scrollY < h * 0.1) moon.drag(grab.x, grab.y, e.clientX, e.clientY);
  });
  on(window, 'pointerup', () => {
    if (grab?.on) moon.release(true);
    grab = null;
  });
  on(window, 'pointercancel', () => {
    moon.release(false);
    grab = null;
  });

  for (const row of rows) {
    on(row, 'pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      hovered = row;
      request();
    });
    on(row, 'pointerleave', () => {
      hovered = null;
      request();
    });
    on(row, 'focus', () => {
      hovered = row.matches(':focus-visible') ? row : hovered;
      request();
    });
    on(row, 'blur', () => {
      hovered = null;
      request();
    });
  }

  on(window, 'scroll', request, { passive: true });
  const sizes = new ResizeObserver(measure);
  sizes.observe(root);
  sizes.observe(pick('main'));
  measure();

  if (calm.matches || scrollY > 40) {
    ready = true;
    line = calm.matches ? '' : '“Previously, on the moon.”';
    request();
  } else {
    moon.play();
    setTimeout(() => {
      if (ready) return;
      line = '[a blade, somewhere]';
      request();
    }, 480);
  }

  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
  on(window, 'load', () => idle(() => [...projects.map((el) => el.dataset.shot), 'moon', 'paul'].forEach(load)));
  on(window, 'scroll', () => idle(() => rows.forEach((el) => load(el.dataset.shot))), { once: true, passive: true });

  return {
    say(text) {
      spoken = text;
      request();
    },
    stop() {
      moved.abort();
      sizes.disconnect();
      moon.stop();
      clearTimeout(waiting);
      cancelAnimationFrame(queued);
    }
  };
}
