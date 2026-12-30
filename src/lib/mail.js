const MAILER =
  'https://script.google.com/macros/s/AKfycbzeCUkjFGpPnztKvc1rRJPXp_q77yGmo2igXZ4zkbh4QCivMxrXjrj-CNi-dMEiM1Ew/exec';

export async function sendMessage(message) {
  const res = await fetch(MAILER, {
    method: 'POST',
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(25000)
  });
  const text = await res.text();
  if (text !== 'ok') throw new Error(text);
}
