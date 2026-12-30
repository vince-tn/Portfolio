import { useCallback, useEffect, useRef, useState } from 'react';
import Typed from './Typed';
import { clean } from '../data/controls';
import { code } from '../lib/code';
import './Ask.css';

const load = () => import('../lib/understand');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const HINT = 'Ask, or type rocket';
const lines = ['What has Paul built?', 'Draw a rocket', 'Make it gold', 'Who is Paul?', HINT];
const problems = {
  429: 'That’s a lot of messages. Wait a minute, then try again.',
  off: 'I can’t answer questions right now. You can still type a shape or a change, or ask Paul under Contact.',
  lost: 'That didn’t go through. Check your connection and try again.'
};

async function answer(message, history, settings, shape) {
  const { background, colour, art, size, text, spacing, sides, order, hidden } = settings;
  const response = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      message,
      history,
      page: { background, colour, art, size, text, spacing, sides, order, hidden, shape: shape.type === 'path' ? 'a drawing' : shape.type === 'logo' ? 'logo' : shape.value }
    }),
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw Object.assign(new Error('ask'), { status: response.status });
  if (!response.headers.get('content-type')?.includes('json')) throw Object.assign(new Error('ask'), { status: 503 });
  return response.json();
}

function useHint(play) {
  const [hint, setHint] = useState('');
  useEffect(() => {
    if (!play) return;
    if (calm.matches) {
      setHint(HINT);
      return;
    }
    let timer = 0;
    let line = 0;
    let at = 0;
    let back = false;
    const step = () => {
      const text = lines[line];
      at += back ? -1 : 1;
      setHint(text.slice(0, at));
      let next = back ? 22 : 62;
      if (!back && at === text.length) {
        if (line === lines.length - 1) return;
        back = true;
        next = 1900;
      } else if (back && at === 0) {
        back = false;
        line++;
        next = 320;
      }
      timer = setTimeout(step, next);
    };
    timer = setTimeout(step, 700);
    return () => clearTimeout(timer);
  }, [play]);
  return hint;
}

export default function Ask({ active, open, settings, shape, changed, act }) {
  const [talk, setTalk] = useState({ said: '', reply: '', written: false });
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState('');
  const [caret, setCaret] = useState({ at: 0, slide: 0, range: false });
  const [focused, setFocused] = useState(false);
  const history = useRef([]);
  const box = useRef(null);
  const hint = useHint(open && active && !focused && !value && !talk.reply && !busy);

  const track = useCallback(() => {
    requestAnimationFrame(() => {
      const el = box.current;
      if (el) setCaret({ at: el.selectionEnd ?? el.value.length, slide: el.scrollLeft, range: el.selectionStart !== el.selectionEnd });
    });
  }, []);

  useEffect(() => {
    if (!open || !active) return;
    const onKey = (e) => {
      if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (e.target.closest?.('input, textarea, select')) return;
      box.current?.focus({ preventScroll: true });
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open, active]);

  const finish = (message, result, { remember = true, written = false } = {}) => {
    setTalk({ said: message, reply: result.reply, written });
    setValue('');
    track();
    if (result.actions.length) act(result.actions);
    if (remember) history.current = [...history.current, { role: 'user', text: message }, { role: 'assistant', text: result.reply }].slice(-8);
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
      const quick = understand(message);
      if (quick) {
        finish(message, quick);
        return;
      }
      code().stir(true);
      try {
        const result = await answer(message, history.current, settings, shape);
        finish(message, { reply: String(result.reply || ''), actions: clean(result.actions, names) }, { written: true });
      } catch (error) {
        const other = error.status === 429 ? null : guess(message);
        if (other) finish(message, other, { remember: false });
        else setTalk({ said: message, reply: error.status === 429 ? problems[429] : error.status ? problems.off : problems.lost, written: false });
      }
    } catch {
      setTalk({ said: message, reply: problems.lost, written: false });
    } finally {
      code().stir(false);
      setBusy(false);
    }
  };

  const { said, reply, written } = talk;
  const typing = focused || value;
  return (
    <div className={`ask${open ? ' is-open' : ''}`}>
      <div className="talk" role="status">
        {said && <p className="said">{said}</p>}
        {busy && <p className="reply">Thinking<b className="cursor" /></p>}
        {reply && (
          <p className="reply">
            <Typed key={said + reply} text={reply} speed={Math.max(6, Math.min(24, 1500 / reply.length))} />
            {written && <small>Answered by AI. It can be wrong.</small>}
          </p>
        )}
      </div>
      <form onSubmit={submit}>
        <i className={`lens${busy ? ' is-busy' : ''}`} aria-hidden="true" />
        <label className="line">
          <input
            ref={box}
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
          {!value && <span className="hint" aria-hidden="true">{focused ? HINT : hint}</span>}
          {!caret.range && <b className="cursor" aria-hidden="true" style={{ '--at': typing ? caret.at : hint.length, '--slide': `${typing ? caret.slide : 0}px` }} />}
        </label>
        <button type="submit" disabled={busy}>
          {busy ? 'Wait' : 'Send'}
        </button>
      </form>
      {changed && (
        <button
          className="reset"
          type="button"
          onClick={() => {
            act([{ do: 'reset', value: '' }]);
            setTalk({ said: '', reply: '', written: false });
          }}
        >
          Reset page
        </button>
      )}
    </div>
  );
}
