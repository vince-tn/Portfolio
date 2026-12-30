import { useState } from 'react';
import Art from './Art';
import { sendMessage } from '../lib/mail';
import './Contact.css';

const EMAIL = 'paulvincentj.alcantara@gmail.com';

const wordmark = async () => {
  await document.fonts.load("600 100px 'Host Grotesk'");
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const pen = canvas.getContext('2d');
  pen.font = "600 100px 'Host Grotesk'";
  pen.letterSpacing = '-4px';
  const size = (100 * 1880) / pen.measureText('Paul Alcantara').width;
  pen.font = `600 ${size}px 'Host Grotesk'`;
  pen.letterSpacing = `${size * -0.04}px`;
  pen.textAlign = 'center';
  pen.fillStyle = '#101010';
  pen.fillText('Paul Alcantara', 1024, 330);
  return canvas;
};

export default function Contact() {
  const [status, setStatus] = useState('idle');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    try {
      await sendMessage(Object.fromEntries(new FormData(form)));
      form.reset();
      setStatus('sent');
    } catch (err) {
      console.error(err);
      setStatus('failed');
    }
  };

  return (
    <section id="contact" className="contact">
      <div className="contact-main">
        <div>
          <h2>Contact</h2>
          <ul>
            <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
            <li><a href="tel:+639763291859">+63 976 329 1859</a></li>
            <li><a href="https://github.com/vince-tn" target="_blank" rel="noopener noreferrer">GitHub</a></li>
            <li><a href="https://www.linkedin.com/in/paul-alcantara/" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
            <li><a href="https://www.reddit.com/user/vince_tn/" target="_blank" rel="noopener noreferrer">Reddit</a></li>
          </ul>
        </div>
        <form onSubmit={handleSubmit}>
          <label>
            Name
            <input type="text" name="name" autoComplete="name" maxLength="100" required />
          </label>
          <label>
            Email
            <input type="email" name="email" autoComplete="email" maxLength="200" required />
          </label>
          <label>
            Message
            <textarea name="message" rows="4" maxLength="4000" required />
          </label>
          <input className="trap" type="text" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" />
          <div className="send">
            <button type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending' : 'Send message'}
            </button>
            <p role="status">
              {status === 'sent' && 'Message sent. I’ll reply by email.'}
              {status === 'failed' && 'Message not sent. Try again, or email me directly.'}
            </p>
          </div>
        </form>
      </div>
      <Art id="name" source={wordmark} last className="wordmark" />
    </section>
  );
}
