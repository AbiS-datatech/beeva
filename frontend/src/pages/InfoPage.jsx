import { INFO_PAGES } from '../data/infoPages';
import useDocumentTitle from '../hooks/useDocumentTitle';
import './InfoPage.css';

export default function InfoPage({ path }) {
  const page = INFO_PAGES[path];
  useDocumentTitle(page.title);
  return (
    <article className="container info">
      <h1 className="info__title">{page.title}</h1>
      <p className="info__intro">{page.intro}</p>
      {page.sections.map(([heading, body]) => (
        <section key={heading} className="info__section">
          <h2>{heading}</h2>
          <p>{body}</p>
        </section>
      ))}
    </article>
  );
}
