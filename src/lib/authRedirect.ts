// @ts-ignore shared plain-JS module also used by SSR
import { localizePath, parseLocalePath } from '../../ssr/i18n.mjs';
import type { LocaleCode } from './i18n';

export const AUTH_REDIRECT_KEY = 'authRedirect';

export interface AuthTarget {
  /** Full same-origin path including any locale prefix, e.g. /zh/submit */
  full: string;
  /** Router-internal path without locale prefix (basename supplies it) */
  internal: string;
  locale: LocaleCode;
}

/**
 * Validate a post-login return path. Only same-origin absolute paths are
 * accepted; anything else (external URLs, protocol-relative, backslashes)
 * falls back to the current locale's home. A path without a locale prefix
 * is interpreted in the current locale, so protected-route redirects that
 * pass the router pathname (/submit under basename /zh) keep their locale.
 */
export function resolveAuthTarget(raw: unknown, currentLocale: LocaleCode): AuthTarget {
  const fallback: AuthTarget = {
    full: localizePath(currentLocale, '/') as string,
    internal: '/',
    locale: currentLocale,
  };
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) {
    return fallback;
  }
  let url: URL;
  try {
    url = new URL(raw, 'https://collectiveai.tools');
  } catch {
    return fallback;
  }
  if (url.origin !== 'https://collectiveai.tools') return fallback;
  const suffix = `${url.search}${url.hash}`;
  const parsed = parseLocalePath(url.pathname) as { locale: LocaleCode; path: string };
  // parseLocalePath reports 'en' both for bare paths and explicit English;
  // a bare path belongs to the locale the user is currently browsing in.
  const hasPrefix = parsed.locale !== 'en';
  const locale = hasPrefix ? parsed.locale : currentLocale;
  const internal = `${hasPrefix ? parsed.path : url.pathname}${suffix}`;
  return { full: `${localizePath(locale, hasPrefix ? parsed.path : url.pathname)}${suffix}`, internal, locale };
}

/** Persist the full localized return path before leaving for OAuth. */
export function storeAuthRedirect(raw: unknown, currentLocale: LocaleCode): AuthTarget {
  const target = resolveAuthTarget(raw, currentLocale);
  try { sessionStorage.setItem(AUTH_REDIRECT_KEY, target.full); } catch { /* storage blocked */ }
  return target;
}

export function clearAuthRedirect() {
  try { sessionStorage.removeItem(AUTH_REDIRECT_KEY); } catch { /* storage blocked */ }
}
