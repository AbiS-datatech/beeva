import { useEffect } from 'react';
import { BRAND } from '../config/brand';

/** Sets the browser tab title: "Page | BÉEVA", or the full brand title when omitted. */
export default function useDocumentTitle(pageTitle) {
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} | ${BRAND.name}` : BRAND.title;
  }, [pageTitle]);
}
