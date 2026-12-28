import { describe, expect, it } from 'vitest';
import { resolveAuthTarget } from './authRedirect';

describe('resolveAuthTarget', () => {
  it('keeps the current locale for router-relative paths', () => {
    expect(resolveAuthTarget('/submit', 'zh')).toEqual({
      full: '/zh/submit', internal: '/submit', locale: 'zh',
    });
    expect(resolveAuthTarget('/', 'zh')).toEqual({
      full: '/zh/', internal: '/', locale: 'zh',
    });
  });

  it('preserves an explicit locale across the OAuth callback', () => {
    // Stored before leaving /zh/login for GitHub; callback lands on English
    // /login, so the target must still resolve to the Chinese page.
    expect(resolveAuthTarget('/zh/submit', 'en')).toEqual({
      full: '/zh/submit', internal: '/submit', locale: 'zh',
    });
    expect(resolveAuthTarget('/zh/dashboard?tab=privacy#top', 'en').full)
      .toBe('/zh/dashboard?tab=privacy#top');
  });

  it('rejects external and protocol-relative targets', () => {
    for (const bad of ['https://evil.example/phish', '//evil.example', '/\\evil.example', '', null, 42]) {
      expect(resolveAuthTarget(bad, 'zh').full).toBe('/zh/');
    }
  });

  it('leaves English paths untouched', () => {
    expect(resolveAuthTarget('/submit', 'en')).toEqual({
      full: '/submit', internal: '/submit', locale: 'en',
    });
  });
});
