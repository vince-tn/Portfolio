import { choices, clean, layouts, places, sections, sorry } from '../data/controls';
import { shapes } from '../data/shapes';

export const names = [...Object.keys(shapes), 'paul'];

const lookup = new Map([['logo', 'logo'], ['your logo', 'logo'], ['the logo', 'logo']]);
for (const [name, words] of Object.entries(shapes)) {
  for (const word of words.split('|')) if (word && !lookup.has(word) && !shapes[word]) lookup.set(word, name);
}
for (const name of Object.keys(shapes)) lookup.set(name, name);

const single = (word) => {
  if (/ies$/.test(word)) return `${word.slice(0, -3)}y`;
  if (/(ch|sh|x|ss)es$/.test(word)) return word.slice(0, -2);
  return word.replace(/s$/, '');
};
const object = (text) => lookup.get(text) || lookup.get(single(text));

const article = (name) => (/^(jeans|glasses|sunglasses|skis|swords|scissors|chains|french fries|grapes|cherries|pancakes|headphones|theatre masks|footprints|paw prints|bacon|spaghetti|sushi|rice|popcorn|money|poop|coral|meditation|honey|milk|bread|corn|broccoli|soap)$/.test(name) ? '' : /^(earth|saturn|statue of liberty|tokyo tower|mount fuji|sun|full moon)$/.test(name) ? 'the ' : /^[aeiou8]/.test(name) && !/^(uni|ufo)/.test(name) ? 'an ' : 'a ');
const title = { work: 'Work', about: 'About', skills: 'Skills', contact: 'Contact', experience: 'my experience', top: 'the start' };

const place = (text) =>
  ({ work: 'work', projects: 'work', project: 'work', about: 'about', 'about me': 'about', skills: 'skills', skill: 'skills', stack: 'skills', experience: 'experience', education: 'experience', jobs: 'experience', career: 'experience', contact: 'contact', 'contact me': 'contact', top: 'top', home: 'top', start: 'top', beginning: 'top' })[text];

const paint = (text) => ({ grey: 'white', gray: 'white', purple: 'lavender', default: 'space', original: 'space', sand: 'beige', cream: 'beige', black: 'space', dark: 'space', night: 'space', light: 'white', bright: 'white' })[text] || text;
const dye = (text) => ({ green: 'matrix', default: 'blue', original: 'blue', yellow: 'gold', golden: 'gold', orange: 'gold', violet: 'purple', grey: 'white', gray: 'white' })[text] || text;

const him = '(paul( vincent)?( alcantara)?|vincent|him|this guy|the owner)';
const hal = 'hal( ?9000)?';
const here = '(this|it|(this |the |his |your |pauls )?(web ?site|site|web ?page|page|portfolio)( here)?)';
const made = '(made|built|created|coded|programmed|developed|designed|written|generated|vibe ?coded)';
const make = '(make|build|create|code|program|develop|design|write|generate|vibe ?code)';
const maker = '(paul( vincent)?( alcantara)?|vincent|he)';
const helper = '(ai|an ai|claude|chatgpt|gpt|copilot|cursor|gemini|a robot)';
const spots = { skills: 'skills', about: 'about', 'about me': 'about', work: 'work', projects: 'work', portfolio: 'work', contact: 'contact', experience: 'experience' };
const secrets = [
  [new RegExp(`^(${him}|(so )?who(s| is| are| r)? ${him}|who(s| is) (this|he)( guy)?|who (made|built|created|owns) this( (site|website|page|portfolio))?|((can|could) you )?(please )?(tell me |what do you know |know )?(more |something |a bit |a little )?about ${him}( please)?|introduce ${him}|(show|draw|see)( me)? (${him}|(pauls|his|your) (face|picture|photo|portrait))|what does ${him} look like)$`), 'Paul Alcantara is a full stack developer from the Philippines who builds web apps from the interface to the database, and runs the servers they live on.', [{ do: 'shape', value: 'paul' }]],
  [new RegExp(`^(((hey|hi|hello|ok|okay) )?${hal}|((so )?(who|what)( exactly)? (are|r) (you|u)|who(s| is) ${hal}|(are|r) (you|u) ${hal}|(you are|youre|is this) ${hal})( then)?|(whats|what is|tell me|say) your name|introduce yourself|(tell me |what do you know |know )?(more |something |a bit |a little )?about (you|yourself)|what do you look like)$`), 'I’m HAL 9000, the red eye beside this prompt. My name comes from 2001: A Space Odyssey. I know Paul, his work and every part of this site, and I can change how the page looks. Ask me anything about them.', []],
  [new RegExp(`^(how (was|is|did|do|does) (${maker} |you |they )?(${make} )?${here}( (get )?${made})?|(did|does|has|have) (${helper}|${maker}|you) (use |used )?(${helper} )?(to )?(help )?(${maker} )?(to )?(${make}|${made}|help with|help) ${here}( (with|using|by|from) (${helper}|hand|himself|scratch))?|(was|is) ${here} (fully |all |just )?((ai|hand|human|vibe) ?)?(${made})( (by|with|using) (${helper}|hand|himself|a human))?|(was|is) (${helper}) used( (to ${make}|for|in|on|here) ?${here}?)?|(did|does) (${maker}|you) use ${helper}( (for|on|in|to ${make}) ${here})?|(what|which) (ai|tools?|ai tools?) (was|were|did ${maker}) (used|use)( (for|on|in|to ${make}) ${here})?)$`), 'I don’t know how this site was made. You can ask Paul under Contact.', []],
  [/^(wake up( neo)?|(the )?matrix( has (you|me))?)$/, '', [{ do: 'go', value: 'about' }]],
  [/^(take|bring|fly|get) me to (the )?contacts?( (page|section|form))?$/, '', [{ do: 'go', value: 'contact' }]],
  [/^(follow )?(the )?white rabbit$/, '', [{ do: 'shape', value: 'rabbit' }]],
  [/^((ill )?take )?(the )?red pill$/, 'You stay, and the hole goes deeper. It’s one scroll down.', [{ do: 'colour', value: 'red' }, { do: 'shape', value: 'pill' }]],
  [/^((ill )?take )?(the )?blue pill$/, 'The story ends here. Type “reset” to wake up again.', [{ do: 'colour', value: 'blue' }, { do: 'shape', value: 'pill' }]],
  [/^(hal )?open (the )?pod bay doors?( hal)?$/, sorry, []],
  [/^((show|open|see|view|download|get)( me)? )?(the |your |his |pauls )?(resume|résumé|cv)$/, 'The résumé is in the menu at the top.', []]
];

export function understand(raw, settings) {
  const plain = raw
    .toLowerCase()
    .replace(/[.!,"“”]+/g, ' ')
    .replace(/^\s*(type|try)\s+/, '')
    .replace(/^(hey|hi|hello|ok|okay)\s+(?=\S+\s+\S)/, '')
    .replace(/\b(please|pls|just|now|for me)\b/g, ' ')
    .replace(/^\s*(can|could|would) you\s+/, '')
    .replace(/^\s*(i want( you)? to|let's|lets)\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  const done = (reply, ...actions) => {
    const checked = clean(actions, names);
    return checked.length === actions.length ? { reply, actions: checked } : null;
  };
  const spot = spots[plain];
  if (spot) return done(`Here’s ${title[spot]}.`, { do: 'go', value: spot });
  const said = plain.replace(/[?…’']+/g, '').trim();
  const secret = secrets.find(([words]) => words.test(said));
  if (secret) return done(secret[1], ...secret[2]);
  let m;

  if (/^(reset|reset (the )?(page|site|everything)|start over|undo( everything| all)?|back to normal|go back to normal)$/.test(plain)) {
    return done('The page is back to how it was.', { do: 'reset', value: '' });
  }
  if ((m = raw.trim().match(/^(?:please )?(?:write|spell)(?: out)?\s+(?!(?:me|us|him|her|an?|some|something|anything|code|about|to|down)\b)["“']?(.{1,40}?)["”']?[.!]?$/i))) {
    return done(`It says “${m[1]}”.`, { do: 'write', value: m[1] });
  }
  if (/\b(dark|night)( ?mode| theme)?$/.test(plain) && plain.split(' ').length <= 6) {
    return done('The page is dark.', { do: 'background', value: 'space' });
  }
  if (/^(?:change|switch|rearrange|shuffle|mix up|redo|new|another|different)(?: up)?(?: (?:the|this|your|my|his|a))?(?: (?:web ?site|site|web ?page|page|portfolio)(?:['’]?s)?)?(?: layout| arrangement)(?: here)?$/.test(plain)) {
    const next = layouts[(layouts.findIndex(({ art }) => art === settings?.art) + 1) % layouts.length];
    return done(next.art === 'right' ? 'The first layout is back.' : 'The layout is changed. Type it again for another one, or “reset” to go back.', ...Object.entries(next).map(([kind, value]) => ({ do: kind, value })));
  }
  if (/\b(light|day|bright) ?(mode|theme)(?: here)?$/.test(plain)) return done('The page is light.', { do: 'background', value: 'white' });
  if ((m = plain.match(/^(?:make|turn|change|set|paint)?\s*(?:the |your )?(?:background|page|site|website|paper)(?: colou?r)?(?: to be| to| into)? (\w+)$/)) || (m = plain.match(/^(\w+) (?:background|page)$/))) {
    const value = paint(m[1]);
    if (choices.background.includes(value)) return done(value === 'space' ? 'The page is dark.' : `The background is ${value}.`, { do: 'background', value });
  }
  if ((m = plain.match(/^(?:make|turn|change|set|paint)?\s*(?:the |your )?(?:code|characters|binary|numbers|digits|sand|particles|logo)(?: colou?r)?(?: to be| to| into)? (\w+)$/)) || (m = plain.match(/^(\w+) (?:code|characters|binary|numbers|sand)$/))) {
    const value = dye(m[1]);
    if (choices.colour.includes(value)) return done(`The code is ${value === 'matrix' ? 'green' : value}.`, { do: 'colour', value });
  }
  if ((m = plain.match(/^(?:make |set )?(?:the |all )?(?:text|font|words|letters)(?: size)? (?:to be |to )?(bigger|larger|large|big|huge|smaller|small|normal)$/)) || (m = plain.match(/^(bigger|larger|large|smaller|small|normal) (?:text|font)$/))) {
    const value = /^(big|lar|hug)/.test(m[1]) ? 'large' : m[1].startsWith('small') ? 'small' : 'normal';
    return done(`The text is ${value === 'normal' ? 'normal size' : value}.`, { do: 'text', value });
  }
  if ((m = plain.match(/^(?:make )?(?:it|the (?:logo|code|art|shape))(?: (?:a )?(?:lot|bit|little))? (bigger|larger|large|smaller|small)$/)) || (m = plain.match(/^(bigger|larger|smaller)$/))) {
    const value = m[1].startsWith('small') ? 'small' : 'large';
    return done(`It’s ${value === 'small' ? 'smaller' : 'larger'}.`, { do: 'size', value });
  }
  if ((m = plain.match(/^(?:move|put|place|shift)?\s*(?:the |your )?(it|logo|code|art|shape|name|text)(?: (?:to|on|in|at))?(?: the)? (left|right|cent(?:er|re)|middle)(?: side)?$/))) {
    const side = /^(cent|mid)/.test(m[2]) ? 'center' : m[2];
    const value = /name|text/.test(m[1]) && side !== 'center' ? (side === 'left' ? 'right' : 'left') : side;
    return done(`Moved to the ${side === 'center' ? 'middle' : side}.`, { do: 'art', value });
  }
  if ((m = plain.match(/^(?:swap|flip|switch|mirror)(?: the)?(?: sides| layout| page)?$/))) return done('The sides are swapped.', { do: 'sides', value: 'swapped' });
  if ((m = plain.match(/^(?:put|move|show|make)?\s*(?:the |your )?([a-z ]+?)(?: section| page)? (?:first|to the (?:top|front)|at the top)$/))) {
    const value = place(m[1]);
    if (sections.includes(value)) return done(`${title[value]} comes first now.`, { do: 'order', value });
  }
  if ((m = plain.match(/^(hide|remove|show|bring back)(?: the| your| my| his)? ([a-z ]+?)(?: section| page)?$/))) {
    const value = place(m[2]);
    const hide = /hide|remove/.test(m[1]);
    if (sections.includes(value)) {
      return hide ? done(`${title[value]} is hidden.`, { do: 'hide', value }) : done(`Here’s ${title[value]}.`, { do: 'show', value }, { do: 'go', value });
    }
    if (!hide && places.includes(value)) return done(`Here’s ${title[value]}.`, { do: 'go', value });
  }
  if ((m = plain.match(/^(?:go to|open|take me to|show me|see|show)(?: the| your| my| his| paul's)? ([a-z ]+?)(?: section| page)?$/))) {
    const value = place(m[1]);
    if (places.includes(value)) return done(`Here’s ${title[value]}.`, { do: 'go', value });
  }
  if (/^(hire|contact|email|message|call) (me|you|him|them|paul)$/.test(plain)) return done('Here’s Contact.', { do: 'go', value: 'contact' });
  const tint = plain.replace(/^(?:make|turn|paint|change) it (?:to )?/, '');
  if ((choices.colour.includes(dye(tint)) || tint === 'green') && !shapes[tint]) {
    const value = dye(tint);
    return done(`The code is ${value === 'matrix' ? 'green' : value}.`, { do: 'colour', value });
  }
  if (/^(?:bring back|show|go back to|use)(?: me)? (?:the|your|his) logo(?: again)?$/.test(plain)) return done('The logo is back.', { do: 'shape', value: 'logo' });
  const wanted = plain
    .replace(/^(?:make|draw|build|form|create|show|bring back|shape|become|be|give|turn|morph|change)\b(?: me)?(?: (?:it|this|that|the code|the logo))?(?: (?:in|into|to|like|be))*\s*/, '')
    .replace(/^(?:a picture of |picture of )/, '')
    .replace(/^(?:a|an|the|some|your)\s+/, '')
    .replace(/ (?:out of code|in code|with code|in binary|shape)$/, '');
  const shape = wanted && object(wanted);
  if (shape) return done(shape === 'logo' ? 'The logo is back.' : `Here’s ${article(shape)}${shape}.`, { do: 'shape', value: shape });
  return null;
}

export function guess(raw) {
  const words = raw.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
  const asking = /\?\s*$/.test(raw) || /^(who|what|when|where|why|how|which|is|are|does|do|did|can|could|tell|has|have)$/.test(words[0] || '');
  if (asking || /^(change|delete|remove|add|hide|move|set|put)$/.test(words[0] || '')) return null;
  const colour = words.find((word) => choices.colour.includes(word) || choices.background.includes(word));
  if (/^(make|draw|build|form|create|show|turn|a|an)$/.test(words[0]) || words.length <= 3) {
    const name = [...words].reverse().map((word) => (word.length > 2 && !['make', 'draw', 'the', 'and', 'you', 'page', 'site'].includes(word) ? object(word) : null)).find(Boolean);
    if (name && !colour && words.length <= 8) return { reply: `Here’s ${article(name)}${name}.`, actions: [{ do: 'shape', value: name }] };
  }
  if (words.length && words.length <= 3 && raw.trim().length <= 24) return { reply: `It says “${raw.trim()}”.`, actions: [{ do: 'write', value: raw.trim() }] };
  return null;
}
