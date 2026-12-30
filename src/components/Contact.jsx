import { memo, useRef, useState } from 'react';
import Screen from './Screen';
import Icon from './Icon';
import { sendMessage } from '../lib/mail';
import { code } from '../lib/code';
import useCode from '../lib/useCode';
import './Contact.css';

const EMAIL = 'paulvincentj.alcantara@gmail.com';
const blank = { name: '', email: '', message: '' };

const ways = [
  [EMAIL, 'gmail', `mailto:${EMAIL}`],
  ['+63 976 329 1859', 'phone', 'tel:+639763291859'],
  ['GitHub', 'github', 'https://github.com/vince-tn'],
  ['LinkedIn', 'linkedin', 'https://www.linkedin.com/in/paul-alcantara/'],
  ['Reddit', 'reddit', 'https://www.reddit.com/user/vince_tn/']
];

function Blank({ as: Tag = 'input', label, hint, value, ...rest }) {
  return (
    <label className={`blank${Tag === 'textarea' ? ' is-long' : ''}`}>
      <span className="only-read">{label}</span>
      <span className="blank-size" aria-hidden="true">{`${value || hint}\u200b`}</span>
      <Tag value={value} placeholder={hint} required {...(Tag === 'input' && { size: 1 })} {...rest} />
    </label>
  );
}

function Contact({ id }) {
  const [status, setStatus] = useState('idle');
  const [letter, setLetter] = useState(blank);
  const stage = useRef(null);
  useCode(id, stage, { type: 'station', enter: 'plain' });

  const write = (e) => setLetter((now) => ({ ...now, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const sheet = e.currentTarget;
    setStatus('sending');
    try {
      await sendMessage(Object.fromEntries(new FormData(sheet)));
      code().send(id, sheet.getBoundingClientRect());
      setLetter(blank);
      setStatus('sent');
    } catch (err) {
      console.error(err);
      setStatus('failed');
    }
  };

  return (
    <Screen id={id} label="Contact" className="contact">
      <div className="contact-stage" ref={stage} />
      <div className="contact-text">
        <h2>Contact Me</h2>
        <form className="letter" onSubmit={handleSubmit}>
          <p>
            Hi Paul, I&apos;m <Blank label="Your name" hint="your name" name="name" type="text" autoComplete="name" maxLength="100" value={letter.name} onChange={write} />.
          </p>
          <Blank as="textarea" label="Your message" hint="Write your message here" name="message" rows="1" maxLength="4000" value={letter.message} onChange={write} />
          <p>
            You can reply to <Blank label="Your email" hint="your email" name="email" type="email" autoComplete="email" maxLength="200" value={letter.email} onChange={write} />.
          </p>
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
        <div className="ways">
          {[ways.slice(0, 2), ways.slice(2)].map((group) => (
            <ul key={group[0][0]}>
              {group.map(([name, icon, url]) => (
                <li key={name}>
                  <a href={url} {...(url.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}>
                    <Icon id={icon} />
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </Screen>
  );
}

export default memo(Contact);
