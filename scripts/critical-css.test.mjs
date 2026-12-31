import { describe, expect, it } from 'vitest';
import {
  collectClassTokens,
  extractCriticalCss,
  inlineCriticalCss,
} from './critical-css.mjs';

const css =
  '@layer theme{:root{--background:0 0% 100%}}' +
  '@layer base{body{margin:0}}' +
  '@layer utilities{.flex{display:flex}.hidden{display:none}' +
  '.sm\\:block{@media (min-width:40rem){display:block}}' +
  '.dark\\:bg-black:where(body[data-theme="dark"] *){background:#000}}' +
  '@keyframes spin{to{transform:rotate(360deg)}}';

describe('extractCriticalCss', () => {
  it('keeps theme/base and above-fold utilities, drops the rest', () => {
    const tokens = collectClassTokens(['className="flex sm:block dark:bg-black"']);
    const critical = extractCriticalCss(css, tokens);
    expect(critical).toContain('--background');
    expect(critical).toContain('body{margin:0}');
    expect(critical).toContain('.flex{display:flex}');
    expect(critical).toContain('sm\\:block');
    expect(critical).toContain('dark\\:bg-black');
    expect(critical).not.toContain('.hidden');
    expect(critical).toContain('@keyframes spin');
  });
});

describe('inlineCriticalCss', () => {
  it('inlines critical CSS and defers the full stylesheet', () => {
    const html =
      '<head><link rel="stylesheet" crossorigin href="/assets/index-abc.css"></head>';
    const out = inlineCriticalCss(html, '.flex{display:flex}');
    expect(out).toContain('<style data-critical>.flex{display:flex}</style>');
    expect(out).toContain(
      '<link rel="preload" as="style" href="/assets/index-abc.css" onload="this.onload=null;this.rel=\'stylesheet\'">',
    );
    expect(out).toContain(
      '<noscript><link rel="stylesheet" href="/assets/index-abc.css"></noscript>',
    );
  });

  it('returns null when there is no stylesheet to defer', () => {
    expect(inlineCriticalCss('<head></head>', '.flex{}')).toBeNull();
  });
});
