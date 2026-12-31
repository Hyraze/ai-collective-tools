import { readFile, rename, writeFile } from 'node:fs/promises';
import { buildCriticalCss, inlineCriticalCss } from './critical-css.mjs';

// Vercel serves filesystem matches before rewrites. Leaving index.html in dist
// would bypass the public renderer on `/`. Preserve the SPA shell at a new path.
const shellUrl = new URL('../dist/app-shell.html', import.meta.url);
await rename(new URL('../dist/index.html', import.meta.url), shellUrl);

// Inline above-the-fold CSS and defer the full stylesheet so it no longer
// blocks first paint (Lighthouse render-blocking audit). If anything about
// the built shell is unexpected, leave the blocking link untouched.
try {
  const html = await readFile(shellUrl, 'utf8');
  const href = html.match(/href="(\/assets\/[^"]+\.css)"/)?.[1];
  if (href) {
    const css = await readFile(new URL(`../dist${href}`, import.meta.url), 'utf8');
    const critical = await buildCriticalCss(css, new URL('../', import.meta.url));
    const rewritten = critical && inlineCriticalCss(html, critical);
    if (rewritten) {
      await writeFile(shellUrl, rewritten);
      console.log(
        `critical-css: inlined ${critical.length} of ${css.length} bytes, deferred ${href}`,
      );
    }
  }
} catch (error) {
  console.warn('critical-css: skipped, keeping blocking stylesheet', error);
}
