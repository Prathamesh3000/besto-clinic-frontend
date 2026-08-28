import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Start every page at the top on navigation.
 *
 * React Router keeps the DOM (and its scroll offsets) between routes, so moving
 * from a long page to another one leaves you part-way down the new page. The
 * window is only half the story: each portal shell scrolls an inner <main>
 * rather than the document, so those are reset too — they carry
 * `data-scroll-root` for that purpose.
 *
 * Runs in a layout effect so the jump happens before paint, and only on a
 * pathname change — query-string updates (filters, deep-link params) must not
 * yank the user back to the top of the page they're already reading.
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    // An anchor link is an explicit request for a position — leave it alone.
    if (hash) return;

    window.scrollTo(0, 0);
    document.querySelectorAll('[data-scroll-root]').forEach((el) => {
      el.scrollTop = 0;
    });
  }, [pathname, hash]);

  return null;
}
