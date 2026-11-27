import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND } from '../../config/brand';
import './AnnouncementBar.css';

const ROTATE_MS = 5000;

/** Top promotional strip. Rotates messages, pausing on hover/focus and for reduced motion. */
export default function AnnouncementBar() {
  const messages = BRAND.announcements;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (messages.length < 2 || paused) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const timer = setInterval(() => setIndex((current) => (current + 1) % messages.length), ROTATE_MS);
    return () => clearInterval(timer);
  }, [paused, messages.length]);

  const current = messages[index];

  return (
    <div
      className="announcement"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="container announcement__inner" role="region" aria-label="Store announcements">
        <p key={index} className="announcement__text" aria-live="off">
          <span>{current.text}</span>
          <Link to={current.to} className="announcement__link">
            {current.linkLabel}
          </Link>
        </p>
      </div>
    </div>
  );
}
