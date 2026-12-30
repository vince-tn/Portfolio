import { useState } from 'react';
import { sendMessage } from '../lib/mail';
import './Footer.css';

const EMAIL = 'paulvincentj.alcantara@gmail.com';

export default function Footer({ onSent }) {
  const [status, setStatus] = useState('idle');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    try {
      await sendMessage(Object.fromEntries(new FormData(form)));
      form.reset();
      setStatus('sent');
      onSent();
    } catch (err) {
      console.error(err);
      setStatus('failed');
    }
  };

  return (
    <footer id="contacts" className="footer" data-scene="contacts">
      <div className="footer-main">
        <h2>The end?</h2>
        <form onSubmit={handleSubmit}>
          <label>
            Your name
            <input type="text" name="name" autoComplete="name" maxLength="100" required />
          </label>
          <label>
            Your email
            <input type="email" name="email" autoComplete="email" maxLength="200" required />
          </label>
          <label className="wide">
            What do you have in mind?
            <textarea name="message" rows="3" maxLength="4000" required />
          </label>
          <input className="trap" type="text" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" />
          <div className="send">
            <button type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending' : 'Send message'}
            </button>
            <p role="status">
              {status === 'sent' && 'Sent. I’ll reply to your email.'}
              {status === 'failed' && (
                <>
                  That didn&apos;t go through. Write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a> instead.
                </>
              )}
            </p>
          </div>
        </form>
      </div>
      <div className="footer-end">
        <ul>
          <li><a href={`mailto:${EMAIL}`}>Email</a></li>
          <li><a href="https://github.com/vince-tn" target="_blank" rel="noopener noreferrer">GitHub</a></li>
          <li><a href="https://www.linkedin.com/in/paul-alcantara/" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
          <li><a href="https://www.reddit.com/user/vince_tn/" target="_blank" rel="noopener noreferrer">Reddit</a></li>
          <li><a href="tel:+639763291859">Phone</a></li>
        </ul>
        <p>© 2026 Paul Alcantara</p>
      </div>
    </footer>
  );
}
