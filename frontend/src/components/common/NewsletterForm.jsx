import { useId, useState } from 'react';
import './NewsletterForm.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Newsletter sign-up. Validates the address on the client.
 * TODO (backend phase): POST the address to the API so it is stored.
 */
export default function NewsletterForm({ tone = 'dark' }) {
  const inputId = useId();
  const messageId = useId();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({ type: 'idle', message: '' });

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!EMAIL_PATTERN.test(email.trim())) {
      setStatus({ type: 'error', message: 'Enter a valid email address, for example name@example.com.' });
      return;
    }
    setStatus({ type: 'success', message: 'Thank you. You are on the list.' });
    setEmail('');
  };

  return (
    <form className={`newsletter newsletter--${tone}`} onSubmit={handleSubmit} noValidate>
      <label htmlFor={inputId} className="sr-only">
        Email address
      </label>
      <div className="newsletter__row">
        <input
          id={inputId}
          type="email"
          className="newsletter__input"
          placeholder="Your email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          aria-invalid={status.type === 'error'}
          aria-describedby={messageId}
        />
        <button type="submit" className="newsletter__submit">
          Subscribe
        </button>
      </div>
      <p
        id={messageId}
        className={`newsletter__message newsletter__message--${status.type}`}
        role="status"
      >
        {status.message}
      </p>
    </form>
  );
}
