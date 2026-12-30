import { memo, useRef, useState } from 'react';
import Screen from './Screen';
import Icon from './Icon';
import { sendMessage } from '../lib/mail';
import { code } from '../lib/code';
import useCode from '../lib/useCode';
import './Contact.css';

const EMAIL = 'paulvincentj.alcantara@gmail.com';

const ways = [
  [EMAIL, 'gmail', `mailto:${EMAIL}`],
  ['+63 976 329 1859', 'phone', 'tel:+639763291859'],
  ['GitHub', 'github', 'https://github.com/vince-tn'],
  ['LinkedIn', 'linkedin', 'https://www.linkedin.com/in/paul-alcantara/'],
  ['Reddit', 'reddit', 'https://www.reddit.com/user/vince_tn/']
];

function Contact({ id, active, rank }) {
  const [status, setStatus] = useState('idle');
  const stage = useRef(null);
  useCode(active, stage, { type: 'rocket', rank, sit: 1 });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    try {
      await sendMessage(Object.fromEntries(new FormData(form)));
      form.reset();
      setStatus('sent');
      code().launch();
    } catch (err) {
      console.error(err);
      setStatus('failed');
    }
  };

  return (
    <Screen id={id} active={active} label="Contact" className="contact">
      <div className="contact-text">
        <h2>Contact</h2>
        <ul className="ways">
          {ways.map(([name, icon, url]) => (
            <li key={name}>
              <a href={url} {...(url.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}>
                <Icon id={icon} />
                {name}
              </a>
            </li>
          ))}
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
        <label className="wide">
          Message
          <textarea name="message" rows="4" maxLength="4000" required />
        </label>
        <input className="trap" type="text" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" />
        <div className="send wide">
          <button type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending' : 'Send message'}
          </button>
          <p role="status">
            {status === 'sent' && 'Message sent. I’ll reply by email.'}
            {status === 'failed' && 'Message not sent. Try again, or email me directly.'}
          </p>
        </div>
      </form>
      <div className="contact-stage" ref={stage} />
    </Screen>
  );
}

export default memo(Contact);
