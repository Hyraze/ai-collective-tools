// Critical CSS extraction for the app shell.
//
// The full Tailwind bundle (~150KB raw) used to block first paint. Instead,
// postbuild inlines the rules the first screen needs — theme/base layers
// plus utilities used by the header and search hero — and loads the full
// stylesheet async (preload + onload swap, same pattern as the font).
// Anything missed is styled a beat later when the full sheet lands; nothing
// depends on the extraction being perfect.

import { readFile } from 'node:fs/promises';

// Above-the-fold sources whose utility classes are critical on every page
// (header) and on the homepage (hero). Keep this list small: every file
// added grows the inlined CSS shipped in each SSR response.
export const CRITICAL_SOURCES = [
  'src/components/Navigation.tsx',
  'src/components/discover/SearchHomeHero.tsx',
];

/** Class-name tokens mentioned in the given source texts. */
export function collectClassTokens(sources) {
  const tokens = new Set();
  for (const source of sources) {
    for (const match of source.matchAll(/[A-Za-z0-9_:\-./[\]#%(),']+/g)) {
      tokens.add(match[0]);
    }
  }
  return tokens;
}

/** Split CSS into top-level [prelude, body] rules by brace matching. */
export function parseRules(css) {
  const rules = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open === -1) break;
    const prelude = css.slice(i, open).trim();
    let depth = 1;
    let j = open + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === '{') depth += 1;
      else if (css[j] === '}') depth -= 1;
      j += 1;
    }
    rules.push([prelude, css.slice(open + 1, j - 1)]);
    i = j;
  }
  return rules;
}

const selectorClasses = (selector) =>
  [...selector.matchAll(/\.((?:\\.|[A-Za-z0-9_-])+)/g)].map((m) =>
    m[1].replace(/\\(.)/g, '$1'),
  );

function keepRule(prelude, body, tokens) {
  if (prelude.startsWith('@')) {
    // @keyframes bodies are percentage stops, not selectors: keep whole.
    if (/^@(-webkit-)?keyframes/.test(prelude)) return `${prelude}{${body}}`;
    const inner = parseRules(body);
    if (!inner.length) return `${prelude}{${body}}`;
    const kept = inner
      .map(([p, b]) => keepRule(p, b, tokens))
      .filter(Boolean)
      .join('');
    return kept ? `${prelude}{${kept}}` : '';
  }
  const classes = selectorClasses(prelude);
  // Element/:root/body rules (preflight, theme vars) are always critical;
  // utility rules only when every class is used above the fold.
  if (!classes.length || classes.every((c) => tokens.has(c))) {
    return `${prelude}{${body}}`;
  }
  return '';
}

/** Extract critical rules from the built stylesheet. */
export function extractCriticalCss(css, tokens) {
  return parseRules(css)
    .map(([prelude, body]) => keepRule(prelude, body, tokens))
    .filter(Boolean)
    .join('');
}

/**
 * Inline critical CSS into the shell and defer the full stylesheet.
 * Returns the rewritten HTML, or null when no stylesheet link is found.
 */
export function inlineCriticalCss(html, criticalCss) {
  const link = html.match(
    /<link[^>]*rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/,
  );
  if (!link) return null;
  const href = link[1];
  const deferred =
    `<style data-critical>${criticalCss}</style>` +
    `<link rel="preload" as="style" href="${href}" onload="this.onload=null;this.rel='stylesheet'">` +
    `<noscript><link rel="stylesheet" href="${href}"></noscript>`;
  return html.replace(link[0], deferred);
}

/** Read above-fold sources from disk and build the critical CSS text. */
export async function buildCriticalCss(css, rootUrl) {
  const sources = await Promise.all(
    CRITICAL_SOURCES.map((path) =>
      readFile(new URL(path, rootUrl), 'utf8').catch(() => ''),
    ),
  );
  return extractCriticalCss(css, collectClassTokens(sources));
}
