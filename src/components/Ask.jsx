import { useCallback, useEffect, useRef, useState } from 'react';
import Typed from './Typed';
import { asks, clean, sorry } from '../data/controls';
import { code } from '../lib/code';
import './Ask.css';

const load = () => import('../lib/understand');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const NAME = 'Paul Alcantara';
const HINT = 'Ask or type a change';
const lines = ['Wake up, Neo', ['Type “bright mode” here', 'Type “bright mode”'], 'Ask what Paul built', ['Type “change website layout”', 'Type “change layout”'], ['Follow the white rabbit', 'The white rabbit'], 'Type “Paul”', 'Take Me to Contact', 'Type “draw a rocket”', 'Ask “who are you?”', 'Type “make it gold”', 'Type “write hello”', 'Type “bigger text”', 'Type “show his work”'];
const silent = { said: '', reply: '', written: false };
const refuse = (reason, message) => (asks(message) ? reason : `${sorry}\n${reason}`.trim());
const problems = {
  429: 'That’s a lot of messages. Wait a minute, then try again.',
  off: 'I can’t answer questions right now. You can still type a shape or a change, or ask Paul under Contact.',
  lost: 'That didn’t go through. Check your connection and try again.'
};

async function answer(message, history, settings, shape, at) {
  const { background, colour, art, size, text, spacing, sides, order, hidden } = settings;
  const response = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      message,
      history,
      page: { at, background, colour, art, size, text, spacing, sides, order, hidden, shape: shape.type === 'path' ? 'a drawing' : shape.type === 'logo' ? 'logo' : shape.value }
    }),
    signal: AbortSignal.timeout?.(30000)
  });
  if (!response.ok) throw Object.assign(new Error('ask'), { status: response.status });
  if (!response.headers.get('content-type')?.includes('json')) throw Object.assign(new Error('ask'), { status: 503 });
  return response.json();
}

function useIdle(play, docked) {
  const text = useRef(null);
  const line = useRef(null);
  useEffect(() => {
    if (!play) return;
    const put = (words, name) => {
      if (!text.current) return;
      text.current.textContent = words;
      text.current.classList.toggle('is-name', name);
      line.current.style.setProperty('--idle', words.length);
    };
    if (calm.matches) {
      put(HINT, false);
      return;
    }
    let timer = 0;
    let turn = docked ? 0 : 1;
    let at = 0;
    let back = false;
    let words = NAME;
    const choose = () => {
      put('0', false);
      const most = Math.floor(line.current.clientWidth / (text.current.getBoundingClientRect().width || 10)) - 1;
      for (let i = 0; i < lines.length; i++) {
        const next = [lines[((turn - 1) / 2) % lines.length]].flat().find((option) => option.length <= most);
        if (next) return next;
        turn += 2;
      }
      return HINT;
    };
    const step = () => {
      const name = turn % 2 === 0;
      if (at === 0) words = name ? NAME : choose();
      at += back ? -1 : 1;
      put(words.slice(0, at), name);
      let next = back ? 26 : 58 + Math.random() * 46;
      if (!back && at === words.length) {
        back = true;
        next = name ? 3200 : 2500;
      } else if (back && at === 0) {
        back = false;
        turn += docked ? 1 : 2;
        next = 380;
      }
      timer = setTimeout(step, next);
    };
    put('', false);
    timer = setTimeout(step, docked ? 450 : 250);
    return () => clearTimeout(timer);
  }, [play, docked]);
  return [text, line];
}

export default function Ask({ open, docked, settings, shape, at, act }) {
  const [talk, setTalk] = useState(silent);
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState('');
  const [caret, setCaret] = useState({ at: 0, slide: 0, range: false });
  const [focused, setFocused] = useState(false);
  const history = useRef([]);
  const whole = useRef(null);
  const box = useRef(null);
  const typing = focused || Boolean(value);
  const [text, line] = useIdle(open && !typing && !busy, docked);
  const { said, reply, written } = talk;

  const track = useCallback(() => {
    requestAnimationFrame(() => {
      const el = box.current;
      if (el) setCaret({ at: el.selectionEnd ?? el.value.length, slide: el.scrollLeft, range: el.selectionStart !== el.selectionEnd });
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (e.target.closest?.('input, textarea, select')) return;
      box.current?.focus({ preventScroll: true });
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!said || busy) return;
    const close = () => setTalk(silent);
    const onPress = ({ target }) => !whole.current.contains(target) && close();
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      close();
    };
    addEventListener('pointerdown', onPress);
    addEventListener('keydown', onKey, true);
    return () => {
      removeEventListener('pointerdown', onPress);
      removeEventListener('keydown', onKey, true);
    };
  }, [said, busy]);

  const finish = (message, result, { remember = true, written = false } = {}) => {
    setTalk(result.reply ? { said: message, reply: result.reply, written } : silent);
    setValue('');
    track();
    if (result.actions.length) act(result.actions);
    if (remember && result.reply) history.current = [...history.current, { role: 'user', text: message }, { role: 'assistant', text: result.reply.replace(`${sorry}\n`, '') }].slice(-8);
  };

  const submit = async (e) => {
    e.preventDefault();
    const message = value.trim();
    if (!message || busy) return;
    if (matchMedia('(pointer: coarse)').matches) box.current.blur();
    setBusy(true);
    setTalk({ said: message, reply: '', written: false });
    try {
      const { understand, guess, names } = await load();
      const quick = understand(message, settings);
      if (quick) {
        finish(message, quick);
        return;
      }
      code().stir(true);
      try {
        const result = await answer(message, history.current, settings, shape, at);
        finish(message, { reply: result.failed ? refuse(result.reply, message) : String(result.reply || ''), actions: clean(result.actions, names) }, { written: true });
      } catch (error) {
        const other = error.status === 429 ? null : guess(message);
        if (other) finish(message, other, { remember: false });
        else setTalk({ said: message, reply: refuse(error.status === 429 ? problems[429] : error.status ? problems.off : problems.lost, message), written: false });
      }
    } catch {
      setTalk({ said: message, reply: refuse(problems.lost, message), written: false });
    } finally {
      code().stir(false);
      setBusy(false);
    }
  };

  return (
    <div className={`ask${open ? ' is-open' : ''}${typing ? ' is-typing' : ''}${busy ? ' is-busy' : ''}`} ref={whole}>
      <form onSubmit={submit}>
        <label className="hal" htmlFor="prompt" aria-hidden="true">
          <i />
        </label>
        <label className="line" ref={line} style={typing ? { '--at': caret.at, '--slide': `${caret.slide}px` } : undefined}>
          <input
            ref={box}
            id="prompt"
            type="text"
            name="message"
            value={value}
            aria-label="Ask about Paul, type a shape, or change the page"
            maxLength={300}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck="false"
            enterKeyHint="send"
            onChange={(e) => {
              setValue(e.target.value);
              track();
            }}
            onSelect={track}
            onKeyUp={track}
            onScroll={track}
            onFocus={() => {
              load();
              setFocused(true);
              track();
            }}
            onBlur={() => setFocused(false)}
          />
          {!typing && <span className="hint" aria-hidden="true" ref={text} />}
          {focused && !value && <span className="hint" aria-hidden="true">{HINT}</span>}
          {!caret.range && <b className="cursor" aria-hidden="true" />}
        </label>
        <button type="submit" tabIndex={value && !busy ? 0 : -1} aria-hidden={value && !busy ? undefined : 'true'} className={value && !busy ? 'ask-send is-on' : 'ask-send'}>
          Send
        </button>
      </form>
      <div className="talk" role="status">
        {said && <p className="said">{said}</p>}
        {busy && (
          <p className="reply">
            Thinking
            <b className="cursor" />
          </p>
        )}
        {reply && (
          <p className="reply">
            <Typed key={said + reply} text={reply} speed={Math.max(6, Math.min(24, 1500 / reply.length))} />
            {written && <small>Answered by AI. It can be wrong.</small>}
          </p>
        )}
      </div>
    </div>
  );
}
