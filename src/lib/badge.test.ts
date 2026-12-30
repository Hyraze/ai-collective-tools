import { describe, expect, it } from 'vitest';
import { badgeHtml, badgeMarkdown, genericBadgeHtml, widgetHtml } from './badge';

describe('badge embeds', () => {
  it('builds v2 html and markdown for tool, mcp and category', () => {
    expect(badgeHtml('tool', 't1', 'light')).toContain('/badge-v2/tool/t1.svg?theme=light');
    expect(badgeMarkdown('mcp', 'srv')).toContain('/badge-v2/mcp/srv.svg?theme=dark');
    expect(badgeHtml('category', 'writing')).toContain('/tools?category=writing?utm_source=badge');
  });
  it('builds the generic pre-listing badge for submit verification', () => {
    const html = genericBadgeHtml();
    expect(html).toContain('https://collectiveai.tools/?utm_source=badge');
    expect(html).toContain('/badge-v2/featured/collective-ai-tools.svg?theme=dark');
  });
  it('builds widget iframe', () => {
    expect(widgetHtml('light')).toContain('/widget/top-tools.html?theme=light');
  });
});
