import { useRef, useState } from 'react';
import { clean } from '../data/controls';
import { sand } from '../lib/sand';
import './Ask.css';

const load = () => import('../lib/understand');
const problems = {
  429: 'That’s a lot of messages. Wait a minute, then try again.',
  off: 'I can’t answer questions right now. You can still type a shape or a change, or ask Paul under Contact.',
  lost: 'That didn’t go through. Check your connection and try again.'
};

async function answer(message, history, settings, shape) {
  const { background, sand: grains, art, size, text, spacing, sides, order, hidden } = settings;
  const response = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      message,
      history,
      page: { background, sand: grains, art, size, text, spacing, sides, order, hidden, shape: shape.type === 'path' ? 'a drawing' : shape.type === 'logo' ? 'logo' : shape.value }
    }),
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw Object.assign(new Error('ask'), { status: response.status });
  if (!response.headers.get('content-type')?.includes('json')) throw Object.assign(new Error('ask'), { status: 503 });
  return response.json();
}

export default function Ask({ settings, shape, changed, act }) {
  const [reply, setReply] = useState('');
  const [written, setWritten] = useState(false);
  const [busy, setBusy] = useState(false);
  const history = useRef([]);
  const box = useRef(null);

  const finish = (message, result, remember = true) => {
    setReply(result.reply);
    if (result.actions.length) act(result.actions);
    if (remember) history.current = [...history.current, { role: 'user', text: message }, { role: 'assistant', text: result.reply }].slice(-8);
  };

  const submit = async (e) => {
    e.preventDefault();
    const message = box.current.value.trim();
    if (!message || busy) return;
    if (matchMedia('(pointer: coarse)').matches) box.current.blur();
    setBusy(true);
    setReply('');
    setWritten(false);
    try {
      const { understand, guess, names } = await load();
      const quick = understand(message);
      if (quick) {
        finish(message, quick);
        box.current.value = '';
        return;
      }
      sand().stir(true);
      try {
        const result = await answer(message, history.current, settings, shape);
        finish(message, { reply: String(result.reply || ''), actions: clean(result.actions, names) });
        setWritten(true);
        box.current.value = '';
      } catch (error) {
        const other = error.status === 429 ? null : guess(message);
        if (other) {
          finish(message, other, false);
          box.current.value = '';
        } else setReply(error.status === 429 ? problems[429] : error.status ? problems.off : problems.lost);
      }
    } catch {
      setReply(problems.lost);
    } finally {
      sand().stir(false);
      setBusy(false);
    }
  };

  return (
    <div className="ask">
      <p className="reply" role="status">
        {reply}
        {written && reply && <small>Answered by AI. It can be wrong.</small>}
      </p>
      <form onSubmit={submit}>
        <input ref={box} type="text" name="message" aria-label="Ask about Paul, type a shape, or change the page" placeholder="Ask a question, or type cat" maxLength={300} autoComplete="off" enterKeyHint="send" onFocus={load} />
        <button type="submit" disabled={busy}>
          {busy ? 'Wait' : 'Send'}
        </button>
      </form>
      {changed && (
        <button className="reset" type="button" onClick={() => { act([{ do: 'reset', value: '' }]); setReply(''); }}>
          Reset page
        </button>
      )}
    </div>
  );
}
