import { Link } from 'react-router-dom';
import { BRAND } from '../../config/brand';
import { FOOTER_GROUPS } from '../../config/navigation';
import Logo from '../common/Logo';
import './Footer.css';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
      

        <div className="footer__grid">
          <div className="footer__brand">
            <Logo variant="light" />
            <p className="footer__tagline">{BRAND.tagline}</p>
            <p className="footer__about">
              Clothing and styling accessories for men and women, chosen for fit, fabric and the way
              they wear.
            </p>
          </div>

          {FOOTER_GROUPS.map((group) => (
            <nav key={group.title} className="footer__col" aria-label={group.title}>
              <h3 className="footer__heading">{group.title}</h3>
              <ul>
                {group.links.map((link) => (
                  <li key={link.path}>
                    <Link to={link.path} className="footer__link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="footer__col">
            <h3 className="footer__heading">Contact</h3>
            <ul>
              <li>
                <a href={`mailto:${BRAND.contact.email}`} className="footer__link">
                  {BRAND.contact.email}
                </a>
              </li>
              <li>
                <a href={`tel:${BRAND.contact.phone.replace(/\s/g, '')}`} className="footer__link">
                  {BRAND.contact.phone}
                </a>
              </li>
              <li className="footer__hours">{BRAND.contact.hours}</li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <p>
            &copy; {CURRENT_YEAR} {BRAND.name}. All rights reserved.
          </p>
          <ul className="footer__social" aria-label="Social media">
            {BRAND.social.map((item) => (
              <li key={item.label}>
                <a href={item.href} className="footer__link" target="_blank" rel="noopener noreferrer">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
