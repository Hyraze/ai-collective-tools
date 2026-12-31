/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import type { PostHog } from 'posthog-js';

/**
 * Privacy-first, cookieless analytics wrapper around PostHog.
 *
 * - Loads `posthog-js` lazily via dynamic import so it stays out of the initial
 *   bundle and off the critical render path (LCP).
 * - Uses in-memory persistence: no cookies and no localStorage, so no cookie
 *   consent banner is required.
 * - No-ops silently when `VITE_POSTHOG_KEY` is not configured, so the site runs
 *   identically with analytics disabled.
 * - Never initializes outside a production build (`import.meta.env.DEV`), so
 *   local development never sends events into production analytics, even if
 *   `VITE_POSTHOG_KEY` happens to be set in `.env.local`.
 */

const DEFAULT_HOST = 'https://us.i.posthog.com';

let clientPromise: Promise<PostHog | null> | null = null;

/**
 * Wait for browser idle (or first interaction) so the PostHog chunk and its
 * config request stay off the LCP critical path. Events queued before load
 * resolve through the same promise, so nothing is dropped — only delayed.
 */
function whenIdle(): Promise<void> {
  return new Promise(resolve => {
    let done = false;
    const events = ['pointerdown', 'keydown', 'touchstart'] as const;
    const finish = () => {
      if (done) return;
      done = true;
      events.forEach(name => window.removeEventListener(name, finish));
      resolve();
    };
    events.forEach(name => window.addEventListener(name, finish, { passive: true, once: true }));
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(finish, { timeout: 3000 });
    } else {
      window.setTimeout(finish, 1500);
    }
  });
}

async function loadClient(): Promise<PostHog | null> {
  if (typeof window === 'undefined') return null;
  if (import.meta.env.DEV) return null;

  const key = import.meta.env.VITE_POSTHOG_KEY;
  if (!key) return null;

  const host = import.meta.env.VITE_POSTHOG_HOST || DEFAULT_HOST;

  await whenIdle();
  const { default: posthog } = await import('posthog-js');
  posthog.init(key, {
    api_host: host,
    persistence: 'memory', // cookieless — no consent banner needed
    capture_pageview: false, // SPA: pageviews are driven manually per route
    // Sharing links are bearer capabilities. Also filter autocapture/referrers.
    before_send: event => ['/collections/shared/', '/dashboard'].some(path => JSON.stringify(event).includes(path)) ? null : event,
    autocapture: true,
    disable_session_recording: true,
    // No surveys or PostHog feature flags on this site (flags are local):
    // skip the surveys chunk and the flags/config request entirely.
    disable_surveys: true,
    advanced_disable_flags: true,
    person_profiles: 'identified_only',
  });

  return posthog;
}

function getClient(): Promise<PostHog | null> {
  if (!clientPromise) clientPromise = loadClient();
  return clientPromise;
}

/**
 * Kick off the lazy load + init once. Safe to call repeatedly.
 */
export function initAnalytics(): void {
  if (clientPromise) return;
  clientPromise = loadClient();
}

/**
 * Record a single-page-app route change as a pageview.
 */
export async function capturePageview(path: string): Promise<void> {
  const client = await getClient();
  client?.capture('$pageview', {
    path,
    $current_url: typeof window !== 'undefined' ? window.location.href : path,
  });
}

/**
 * Record a custom product event (tool click, search, outbound link, ...).
 * This is the signal that powers curation decisions.
 */
export async function captureEvent(
  event: string,
  properties?: Record<string, unknown>,
): Promise<void> {
  const client = await getClient();
  client?.capture(event, properties);
}
