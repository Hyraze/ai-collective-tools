import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// useLayoutEffect warns during SSR; fall back to useEffect on the server.
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Scroll to the top on route (pathname) changes — e.g. footer links to
 * /blog, /sponsor, /terms — so the new page doesn't open at the footer.
 *
 * Exceptions:
 * - Hash links scroll to their target element instead (retrying briefly
 *   while lazy route content mounts).
 * - Back/forward (POP) keeps the browser's own scroll restoration.
 * - Search-only changes (filters, ?prompt= modals) don't move the page.
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const previousPathname = useRef(pathname);

  useIsomorphicLayoutEffect(() => {
    const pathnameChanged = previousPathname.current !== pathname;
    previousPathname.current = pathname;

    if (navigationType === 'POP') return;
    if (!pathnameChanged && !hash) return;

    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      let attempts = 0;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const scrollToTarget = () => {
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView();
        } else if (attempts < 20) {
          attempts += 1;
          timer = setTimeout(scrollToTarget, 50);
        } else {
          window.scrollTo(0, 0);
        }
      };
      scrollToTarget();
      return () => {
        if (timer) clearTimeout(timer);
      };
    }

    if (pathnameChanged) window.scrollTo(0, 0);
  }, [pathname, hash, navigationType]);

  return null;
}
