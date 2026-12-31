import { codes, papers } from './colours.js';

export const sorry = 'I’m sorry, Dave. I’m afraid I can’t do that.';

export const sections = ['skills', 'about', 'work', 'contact'];

export const defaults = {
  background: 'space',
  colour: 'blue',
  art: 'right',
  size: 'normal',
  text: 'normal',
  spacing: 'normal',
  sides: 'normal',
  order: sections,
  hidden: []
};

export const choices = {
  background: Object.keys(papers),
  colour: Object.keys(codes),
  art: ['left', 'center', 'right'],
  size: ['small', 'normal', 'large'],
  text: ['small', 'normal', 'large'],
  spacing: ['tight', 'normal', 'wide'],
  sides: ['normal', 'swapped']
};

export const places = ['top', ...sections, 'experience'];

export const layouts = [
  { art: 'left', sides: 'swapped' },
  { art: 'center', sides: 'normal' },
  { art: 'right', sides: 'normal' }
];

const list = (value) => [...new Set(String(value).toLowerCase().split(/[\s,]+/))].filter((id) => sections.includes(id));

export function check(action, names) {
  if (!action || typeof action.do !== 'string' || typeof action.value !== 'string') return null;
  const kind = action.do;
  const value = action.value.trim();
  const low = value.toLowerCase();
  if (kind === 'reset') return { do: kind, value: '' };
  if (choices[kind]) return choices[kind].includes(low) ? { do: kind, value: low } : null;
  if (kind === 'shape') return low === 'logo' || names.includes(low) ? { do: kind, value: low } : null;
  if (kind === 'write') {
    const text = value.replace(/\s+/g, ' ').slice(0, 40).trim();
    return text ? { do: kind, value: text } : null;
  }
  if (kind === 'draw') {
    return value.length <= 3000 && /^[Mm][-\d\s.,eEmMlLhHvVcCsSqQtTaAzZ]+$/.test(value) ? { do: kind, value } : null;
  }
  if (kind === 'order') {
    const first = list(value);
    return first.length ? { do: kind, value: first.join(',') } : null;
  }
  if (kind === 'hide' || kind === 'show') return sections.includes(low) ? { do: kind, value: low } : null;
  if (kind === 'go') return places.includes(low) ? { do: kind, value: low } : null;
  return null;
}

export const clean = (actions, names) => (Array.isArray(actions) ? actions.slice(0, 8).map((action) => check(action, names)).filter(Boolean) : []);

export function apply(settings, actions) {
  let next = settings;
  for (const { do: kind, value } of actions) {
    if (kind === 'reset') next = defaults;
    else if (choices[kind]) next = { ...next, [kind]: value };
    else if (kind === 'order') {
      const first = value.split(',');
      next = { ...next, order: [...first, ...next.order.filter((id) => !first.includes(id))] };
    } else if (kind === 'show') next = { ...next, hidden: next.hidden.filter((id) => id !== value) };
    else if (kind === 'hide' && !next.hidden.includes(value)) next = { ...next, hidden: [...next.hidden, value] };
  }
  return next;
}
