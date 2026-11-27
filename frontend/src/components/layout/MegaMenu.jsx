import { useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { NAV_SECTIONS } from '../../config/navigation';
import useEscapeKey from '../../hooks/useEscapeKey';
import './MegaMenu.css';

const CLOSE_DELAY_MS = 120;

/**
 * Desktop primary navigation (shown from 1024px up).
 * Panels open on hover and keyboard focus, and close on Escape, on leaving,
 * on link click and on route change. Data comes from config/navigation.js.
 */
export default function MegaMenu() {
  const { pathname } = useLocation();
  const [openId, setOpenId] = useState(null);
  const [lastPath, setLastPath] = useState(pathname);
  const closeTimer = useRef(null);

  // Close any open panel when the route changes.
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpenId(null);
  }

  useEscapeKey(() => setOpenId(null), openId !== null);

  const open = (id) => {
    clearTimeout(closeTimer.current);
    setOpenId(id);
  };

  const scheduleClose = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenId(null), CLOSE_DELAY_MS);
  };

  const closeNow = () => {
    clearTimeout(closeTimer.current);
    setOpenId(null);
  };

  return (
    <nav className="mega" aria-label="Primary">
      <ul className="mega__list">
        {NAV_SECTIONS.map((section) => {
          const isOpen = openId === section.id;
          const panelId = `mega-panel-${section.id}`;

          return (
            <li
              key={section.id}
              className="mega__item"
              onMouseEnter={() => open(section.id)}
              onMouseLeave={scheduleClose}
              onFocus={() => open(section.id)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) scheduleClose();
              }}
            >
              <NavLink
                to={section.path}
                className="mega__trigger"
                aria-haspopup="true"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={closeNow}
              >
                {section.label}
                <ChevronDown size={14} strokeWidth={1.75} className="mega__chevron" aria-hidden="true" />
              </NavLink>

              <div id={panelId} className="mega__panel" data-open={isOpen}>
                <div className="container mega__inner">
                  <div className="mega__groups">
                    {section.groups.map((group) => (
                      <div key={group.title} className="mega__group">
                        <Link to={group.path} className="mega__heading" onClick={closeNow}>
                          {group.title}
                        </Link>
                        {group.links.length > 0 ? (
                          <ul className={`mega__links mega__links--cols-${group.columns}`}>
                            {group.links.map((link) => (
                              <li key={link.path}>
                                <Link to={link.path} className="mega__link" onClick={closeNow}>
                                  {link.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mega__blurb">{group.blurb}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  <aside className="mega__feature">
                    <p className="mega__feature-title">{section.feature.title}</p>
                    <p className="mega__feature-text">{section.feature.text}</p>
                    <Link to={section.feature.path} className="text-link" onClick={closeNow}>
                      {section.feature.cta}
                    </Link>
                  </aside>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
