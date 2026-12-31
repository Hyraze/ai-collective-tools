// Public, read-only HTML for every visitor, not a bot-specific alternate site.
// Supplies public data/metadata and a lightweight error/test fallback. Production
// successful responses inject the shared React tree and its hydration snapshot.
import { clean } from './text.mjs';
import {
  ABOUT,
  FAQ_ITEMS,
  FAQ_TITLE,
  GITHUB_URL,
  HOME_DESCRIPTION,
  OG_IMAGE_URL,
  PAGES,
  SITE_NAME,
  SITE,
} from './site-content.mjs';
import {
  aboutPageJsonLd,
  faqPageJsonLd,
  homeStructuredData,
  listStructuredData,
  mcpStructuredData,
  organizationJsonLd,
  toolStructuredData,
  breadcrumbJsonLd,
} from './structured-data.mjs';
import {
  ABOUT_I18N, FAQ_I18N, LOCALES, alternateLinks, localeByCode, localizePath,
  pageMeta, parseLocalePath, t, translateCategory, translatePricing, withAiToolsLang,
} from './i18n.mjs';
import { BLOG_DESCRIPTION, blogIndexJsonLd, blogPostingJsonLd } from './blog.mjs';
import { loadBlogPosts } from './blog-loader.mjs';
import { GUIDES, guideBySlug, guideEndpoint, guideTitle, guideDescription, guideItemLink } from './guides.mjs';
import { INFO_PAGES, INFO_UPDATED, SPONSOR_PAGE } from './info-pages.mjs';

export { SITE, clean };
export const PUBLIC_PATHS = [
  '/',
  '/tools',
  '/mcp-catalog',
  '/prompts',
  '/skills',
  '/trending',
  '/leaderboard',
  '/about',
  '/faq',
  '/agents',
  '/badge',
  '/blog',
  '/guides',
  '/terms',
  '/privacy',
  '/sponsor',
  '/mcp-tester',
  '/llms-validator',
  '/stacks',
  '/stacks/zero-dollar-oss-coding',
  '/stacks/claude-mcp-starter-pack',
];
const escape = value =>
  String(value ?? '').replace(
    /[&<>"']/g,
    char =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ]
  );
const array = value => {
  if (!Array.isArray(value)) throw new Error('Invalid public data');
  return value;
};
// Hydration snapshot for /prompts: first page of 10 (Fabric-first, sorted
// server-side) + total. Load more/search/filter fetch further pages.
export const trimPromptsSnapshot = (endpoint, data) => {
  if (!Array.isArray(data?.prompts)) return data;
  // Homepage rows never need full prompt content in the hydration snapshot
  // (56KB for 6 rows); copy/modal fetch the single prompt on demand.
  if (endpoint.startsWith('/api/prompts?limit=6')) {
    return {
      ...data,
      prompts: data.prompts.map(({ content, externalId, __v, status, isPublic, ...rest }) => rest),
    };
  }
  if (!endpoint.startsWith('/api/prompts?limit=10')) return data;
  return {
    ...data,
    prompts: data.prompts.slice(0, 10),
    total: typeof data.total === 'number' ? data.total : data.prompts.length,
  };
};
// Display-only category/pricing labels; listing names never translate.
const names = (value, locale, translate) =>
  Array.isArray(value)
    ? value
        .map(item => (typeof item === 'string' ? item : item.name))
        .filter(Boolean)
        .map(name => (translate ? translate(locale, name) : name))
        .join(', ')
    : '';
const safeUrl = value => {
  try {
    const u = new URL(value);
    return ['http:', 'https:'].includes(u.protocol) ? u.href : '';
  } catch {
    return '';
  }
};
const externalLink = (url, label) =>
  safeUrl(url)
    ? `<a href="${escape(safeUrl(url))}" rel="noopener noreferrer">${escape(label)}</a>`
    : '';
const toolLink = tool => `/tools/${encodeURIComponent(tool._id)}`;
const mcpLink = tool =>
  `/mcp-catalog/${encodeURIComponent(tool.id || tool._id)}`;
const heading = (title, body) =>
  `<section><h2>${escape(title)}</h2>${body}</section>`;
const list = (title, items) =>
  Array.isArray(items) && items.length
    ? heading(
        title,
        `<ul>${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`
      )
    : '';
const cards = (items, href, locale = 'en') =>
  `<ul class="public-cards">${items.map(item => `<li><h3>${href(item) ? `<a href="${escape(href(item))}">${escape(item.name || item.title)}</a>` : escape(item.name || item.title)}</h3><p>${escape(clean(item.description || item.subtitle || ''))}</p>${item.categories ? `<p>${escape(names(item.categories, locale, translateCategory))}</p>` : ''}${item.pricing ? `<p>${escape(names(item.pricing, locale, translatePricing))}</p>` : ''}</li>`).join('')}</ul>`;
const optionalCards = (title, items, href, locale = 'en') =>
  heading(
    title,
    Array.isArray(items)
      ? cards(items.slice(0, 12), href, locale)
      : '<p>This section is temporarily unavailable.</p>'
  );

const featureList = () =>
  `<ul>${PAGES.map(item => `<li><a href="${item.path}">${escape(item.name)}</a>: ${escape(item.description)}</li>`).join('')}</ul>`;

function aboutPage() {
  return page(
    '/about',
    'About Collective AI Tools | Open-Source AI Tools Directory',
    'Collective AI Tools is an open-source, community-curated directory of AI tools, MCP servers, prompts, and agent skills.',
    `<h1>${escape(ABOUT.title)}</h1><p>${escape(ABOUT.lead)}</p>` +
      heading(ABOUT.featuresHeading, featureList()) +
      list(ABOUT.openSourceHeading, ABOUT.openSource) +
      `<p><a href="/faq">Read the FAQ</a> or <a href="${GITHUB_URL}" rel="noopener noreferrer">view the source on GitHub</a>.</p>`,
    [aboutPageJsonLd(), breadcrumbJsonLd([{ name: 'About', path: '/about' }])]
  );
}

function faqPage() {
  return page(
    '/faq',
    'FAQ | Collective AI Tools',
    'Answers about Collective AI Tools: what it lists, MCP servers, how to submit a tool, the leaderboard, and open-source licensing.',
    `<h1>${escape(FAQ_TITLE)}</h1>` +
      FAQ_ITEMS.map(item =>
        heading(item.question, `<p>${escape(item.answer)}</p>`)
      ).join(''),
    [faqPageJsonLd(), breadcrumbJsonLd([{ name: 'FAQ', path: '/faq' }])]
  );
}


// Fallback HTML if React SSR fails: plain escaped text, markdown markers
// stripped. The React tree is the primary render.
const blogBodyHtml = body =>
  body
    .split(/\n{2,}/)
    .map(block => {
      const text = block.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_`]/g, '').trim();
      if (!text) return '';
      if (text.startsWith('## ')) return `<h2>${escape(text.slice(3))}</h2>`;
      if (text.startsWith('# ')) return `<h2>${escape(text.slice(2))}</h2>`;
      return `<p>${escape(text.replace(/\n/g, ' '))}</p>`;
    })
    .join('');

function blogIndexPage() {
  const posts = loadBlogPosts();
  return page(
    '/blog',
    'Blog | Collective AI Tools',
    BLOG_DESCRIPTION,
    '<h1>Blog</h1><p>Notes from running the open index. No pay-to-rank, here either.</p>' +
      posts
        .map(
          post =>
            `<article><p>${escape(post.date)} · ${post.readingMinutes} min read</p><h2><a href="/blog/${post.slug}">${escape(post.title)}</a></h2><p>${escape(post.description)}</p></article>`
        )
        .join('') +
      '<p><a href="/blog/rss.xml">RSS feed</a></p>',
    [blogIndexJsonLd(posts), breadcrumbJsonLd([{ name: 'Blog', path: '/blog' }])]
  );
}

function blogPostPage(slug) {
  const post = loadBlogPosts().find(item => item.slug === slug);
  if (!post) return failure(`/blog/${slug}`, 404);
  return {
    ...page(
      `/blog/${post.slug}`,
      `${post.title} | Collective AI Tools`,
      post.description,
      `<p><a href="/blog">← Blog</a></p><h1>${escape(post.title)}</h1><p>${escape(post.description)}</p><p>${escape(post.author)} · ${escape(post.date)} · ${post.readingMinutes} min read</p>` +
        blogBodyHtml(post.body),
      [
        blogPostingJsonLd(post),
        breadcrumbJsonLd([
          { name: 'Blog', path: '/blog' },
          { name: post.title, path: `/blog/${post.slug}` },
        ]),
      ]
    ),
    type: 'article',
    image: post.image,
    article: { published: post.date, author: post.author, tags: post.tags },
  };
}


const infoBody = lines =>
  lines.map(line => line.startsWith('- ') ? `<li>${escape(line.slice(2))}</li>` : `<p>${escape(line)}</p>`).join('');
function infoPage(info) {
  let extra = '';
  if (info.path === '/sponsor') {
    extra =
      heading('Placements', SPONSOR_PAGE.placements.map(p =>
        `<article><h3>${escape(p.name)} — Sponsored</h3><p>${escape(p.where)}</p><p>${escape(p.benefit)}</p></article>`).join('')) +
      `<p><a href="mailto:hello@collectiveai.tools?subject=Sponsor%20pricing">Email hello@collectiveai.tools for pricing</a></p>` +
      SPONSOR_PAGE.faqs.map(([q, a]) => heading(q, `<p>${escape(a)}</p>`)).join('');
  }
  return page(
    info.path,
    info.title,
    info.description,
    `<h1>${escape(info.heading)}</h1><p>${escape(info.lead)}</p><p>Last updated ${escape(INFO_UPDATED)}</p>` +
      extra +
      info.sections.map(([title, lines]) => heading(title, infoBody(lines))).join(''),
    [
      { '@context': 'https://schema.org', '@type': 'WebPage', name: info.heading, url: SITE + info.path, description: info.description },
      breadcrumbJsonLd([{ name: info.heading, path: info.path }]),
    ]
  );
}

function agentsPage() {
  return page(
    '/agents',
    'For Agents — Collective MCP Server & API | Collective AI Tools',
    'Connect Claude, Cursor, or Codex to the Collective AI Tools index over MCP: search tools with checked pricing, compare tools, find MCP servers, prompts, and skills. Read-only, no auth, cite the listing.',
    '<h1>For agents</h1>' +
      '<p>The index is built for agents too. Connect over MCP and your agent can search tools with pricing checked during community review, compare them, and find MCP servers, prompts, and skills — every result cites its listing page. Read-only, no auth, no pay-to-rank.</p>' +
      `<p>MCP endpoint: <code>${SITE}/mcp</code> (stateless Streamable HTTP, JSON-RPC 2.0).</p>` +
      heading('Connect', '<ul>' +
        '<li>Claude Code: <code>claude mcp add --transport http collective-ai-tools ' + SITE + '/mcp</code></li>' +
        '<li>Cursor / Claude Desktop: add {"mcpServers":{"collective-ai-tools":{"type":"http","url":"' + SITE + '/mcp"}}} to .cursor/mcp.json or claude_desktop_config.json.</li>' +
        '<li>Codex: add [mcp_servers.collective-ai-tools] with url = "' + SITE + '/mcp" to ~/.codex/config.toml.</li></ul>') +
      heading('Tools your agent gets', '<ul>' +
        '<li><code>search_tools</code> — search AI tools by query, category, and pricing tier.</li>' +
        '<li><code>get_tool</code> — full listing for one tool, with pricing tier and checked date when recorded.</li>' +
        '<li><code>compare_tools</code> — side-by-side comparison of 2–5 tools.</li>' +
        '<li><code>get_leaderboard</code> — community-voted top tools; vote totals intentionally unpublished.</li>' +
        '<li><code>find_mcp_server</code> — find MCP servers by query, category, or language.</li>' +
        '<li><code>search_prompts</code> — search the prompts library with deep links.</li>' +
        '<li><code>search_skills</code> — search agent skills with install commands.</li></ul>') +
      heading('Citation rules', '<ul><li>Cite the listing_url returned in each result.</li><li>Pricing can change — tell users to confirm current plans.</li><li>Never invent scores, votes, or ratings.</li></ul>') +
      `<p><a href="/openapi.json">OpenAPI spec</a> · <a href="/llms.txt">llms.txt</a> · <a href="/ai-data.json">ai-data.json</a></p>`,
    [breadcrumbJsonLd([{ name: 'For Agents', path: '/agents' }])]
  );
}

export function isPublicPath(path) {
  if (typeof path !== 'string') return false;
  const { path: base } = parseLocalePath(path);
  return (
    PUBLIC_PATHS.includes(base) ||
    /^\/tools\/[a-fA-F0-9]{24}$/.test(base) ||
    /^\/mcp-catalog\/[a-zA-Z0-9][a-zA-Z0-9._~-]*$/.test(base) ||
    /^\/blog\/[a-z0-9][a-z0-9-]*$/.test(base) || /^\/guides\/[a-z0-9][a-z0-9-]*$/.test(base)
  );
}

function page(path, title, description, content, structuredData) {
  return { status: 200, path, title, description, content, structuredData };
}

function failure(path, status) {
  const { locale } = parseLocalePath(path);
  const heading = t(locale, status === 404 ? 'pageNotFound' : 'temporarilyUnavailable');
  return {
    status,
    path: isPublicPath(path) ? path : '/',
    title: `${heading} | Collective AI Tools`,
    description: '',
    content: `<h1>${escape(heading)}</h1><p>${escape(t(locale, status === 404 ? 'listingNotFound' : 'couldNotLoad'))}</p><a href="${localizePath(locale, '/')}">${escape(t(locale, 'backToDiscovery'))}</a>`,
  };
}

const LOCALIZABLE = /^\/(tools|mcp-catalog|prompts|skills|trending|leaderboard|about|faq|agents|badge|submit|guides)(\/|\?|$)/;
function localizeContent(content, locale) {
  if (locale === 'en' || typeof content !== 'string') return content;
  return content.replace(/href="\/(tools|mcp-catalog|prompts|skills|trending|leaderboard|about|faq|agents|badge|submit|guides)([^"]*)"/g,
    (_, route, rest) => `href="${localizePath(locale, `/${route}${rest}`)}"`)
    .replace(/href="\/"/g, `href="${localizePath(locale, '/')}"`);
}
function localizeStructured(value, locale) {
  if (locale === 'en') return value;
  if (typeof value === 'string') {
    if (value.startsWith(`${SITE}/`)) {
      const rest = value.slice(SITE.length);
      return LOCALIZABLE.test(rest) || rest === '/' ? SITE + localizePath(locale, rest) : value;
    }
    return LOCALIZABLE.test(value) ? localizePath(locale, value) : value;
  }
  if (Array.isArray(value)) return value.map(v => localizeStructured(v, locale));
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localizeStructured(v, locale)]));
  return value;
}
function localizePage(result, locale, basePath) {
  const out = { ...result, locale, basePath, path: localizePath(locale, result.path) };
  if (locale === 'en') return out;
  const meta = pageMeta(locale, basePath);
  if (basePath === '/') { out.title = t(locale, 'homeTitle'); out.description = t(locale, 'homeDesc'); }
  else if (meta) { out.title = meta[0]; out.description = meta[1]; }
  const guide = basePath.startsWith('/guides/') ? guideBySlug(basePath.split('/')[2]) : null;
  if (guide) { out.title = `${guideTitle(guide, locale)} | Collective AI Tools`; out.description = guideDescription(guide, locale); out.content = out.content.replace(/<h1>[^<]*<\/h1>/, `<h1>${escape(guideTitle(guide, locale))}</h1>`); }
  if (basePath === '/guides' && locale === 'zh') { out.title = 'AI 工具指南 | Collective AI Tools'; out.description = '按任务挑选 AI 工具，定价已核查。'; }
  out.content = localizeContent(out.content, locale);
  if (basePath === '/about' && ABOUT_I18N[locale]) {
    const a = ABOUT_I18N[locale];
    out.content = `<h1>${escape(a.title)}</h1><p>${escape(a.lead)}</p>` +
      heading(a.featuresHeading, `<ul>${PAGES.map(item => `<li><a href="${localizePath(locale, item.path)}">${escape(a.pages[item.path]?.[0] ?? item.name)}</a>: ${escape(a.pages[item.path]?.[1] ?? item.description)}</li>`).join('')}</ul>`) +
      list(a.openSourceHeading, a.openSource) +
      `<p><a href="${localizePath(locale, '/faq')}">${escape(t(locale, 'readFaq'))}</a> ${escape(t(locale, 'or'))} <a href="${GITHUB_URL}" rel="noopener noreferrer">${escape(t(locale, 'viewSource'))}</a>.</p>`;
  }
  if (basePath === '/faq' && FAQ_I18N[locale]) {
    const faq = FAQ_I18N[locale];
    out.content = `<h1>${escape(faq.title)}</h1>` + faq.items.map(([q, a]) => heading(q, `<p>${escape(a)}</p>`)).join('');
    out.structuredData = [{
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faq.items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    }, breadcrumbJsonLd([{ name: t(locale, 'faq'), path: localizePath(locale, '/faq') }])];
    return out;
  }
  if (basePath === '/') {
    out.content = out.content
      .replace('<h1>Find AI tools actually worth using</h1>', `<h1>${escape(t(locale, 'heroTitleA'))} ${escape(t(locale, 'heroTitleB'))} ${escape(t(locale, 'heroTitleC'))}</h1>`)
      .replace('Collective AI Tools is the open index of AI tools and MCP servers. Pricing tags are checked during community review, and rank is never for sale.', escape(t(locale, 'footerTagline')))
      .replace('<h2>What pricing checked means</h2>', `<h2>${escape(t(locale, 'pricingQ'))}</h2>`)
      .replace('<h2>Tools</h2>', `<h2>${escape(t(locale, 'tools'))}</h2>`)
      .replace('<h2>MCP servers</h2>', `<h2>${escape(t(locale, 'mcpServers'))}</h2>`)
      .replace('<h2>Prompts</h2>', `<h2>${escape(t(locale, 'typePrompt'))}</h2>`)
      .replace('<h2>Skills</h2>', `<h2>${escape(t(locale, 'skills'))}</h2>`)
      .replace('<h2>Trending repositories</h2>', `<h2>${escape(t(locale, 'trending'))}</h2>`);
  }
  out.structuredData = localizeStructured(out.structuredData, locale);
  return out;
}

export async function loadPublicPage(rawPath, getJson, query = {}) {
  if (typeof rawPath !== 'string' || !rawPath.startsWith('/'))
    return localizePage(failure('/', 404), 'en', '/');
  const { locale, path } = parseLocalePath(rawPath);
  const result = await loadBasePublicPage(path, getJson, query, locale);
  return localizePage(result, locale, path);
}

async function loadBasePublicPage(path, getJson, query = {}, locale = 'en') {
  if (!isPublicPath(path)) return failure('/', 404);
  try {
    if (path.startsWith('/tools/')) {
      const result = await getJson(
        withAiToolsLang(`/api/ai-tools/${encodeURIComponent(path.split('/')[2])}`, locale)
      );
      const tool = result.data;
      if (
        !tool ||
        typeof tool.name !== 'string' ||
        typeof tool.description !== 'string'
      )
        throw new Error('Invalid tool');
      const description = clean(tool.description);
      const pricingSource = safeUrl(tool.pricingUrl);
      const content =
        `<h1>${escape(tool.name)}</h1><p>${escape(description)}</p><p>${escape(names(tool.categories, locale, translateCategory))}</p>${externalLink(tool.website || tool.url, t(locale, 'visitWebsite'))}` +
        list(t(locale, 'idealUseCases'), tool.useCases) +
        list(t(locale, 'limitations'), tool.limitations) +
        list(t(locale, 'examples'), tool.examples) +
        list(t(locale, 'alternatives'), tool.alternatives) +
        heading(
          t(locale, 'pricing'),
          `<p>${escape(names(tool.pricing, locale, translatePricing))}</p><p>${escape(tool.pricingDetails || '')}</p><p>${tool.pricingCheckedAt && pricingSource ? escape(t(locale, 'pricingCheckedOn', { date: tool.pricingCheckedAt })) : escape(t(locale, 'noPricingDate'))} ${escape(t(locale, 'checkProviderPlans'))}</p>${externalLink(pricingSource || tool.website || tool.url, t(locale, 'checkPricingSource'))}`
        ) +
        (result.related?.length
          ? heading(t(locale, 'relatedTools'), cards(result.related, toolLink, locale))
          : '');
      return page(
        path,
        `${tool.name}: Details & Reviews | Collective AI Tools`,
        description.slice(0, 160),
        content,
        toolStructuredData(tool, path)
      );
    }
    if (path.startsWith('/mcp-catalog/')) {
      const result = await getJson(
        withAiToolsLang(`/api/mcp?id=${encodeURIComponent(path.split('/')[2])}&limit=1`, locale)
      );
      const server = array(result.data)[0];
      if (!server) return failure(path, 404);
      return page(
        path,
        `${server.name} | Collective AI Tools`,
        clean(server.description).slice(0, 160),
        `<h1>${escape(server.name)}</h1><p>${escape(clean(server.description))}</p><p>${escape(server.longDescription || '')}</p>${list('Features', server.features)}${list('Requirements', server.requirements)}${externalLink(server.githubUrl, 'GitHub repository')}`,
        mcpStructuredData(server, path)
      );
    }
    if (path === '/guides') return page(path, 'AI Tool Guides | Collective AI Tools', 'Best AI tools by job, ranked by the community with pricing checked.', '<h1>AI tool guides</h1><p>Tell me the job. I’ll find the tool.</p>' + GUIDES.map(g=>`<article><h2><a href="/guides/${g.slug}">${escape(guideTitle(g,locale))}</a></h2><p>${escape(guideDescription(g,locale))}</p></article>`).join(''), listStructuredData(locale==='zh'?'AI 工具指南':'AI Tool Guides', path, GUIDES.map(g=>({name:guideTitle(g,locale),path:`/guides/${g.slug}`}))));
    if (path.startsWith('/guides/')) { const guide=guideBySlug(path.split('/')[2]); if(!guide) return failure(path,404); const result=await getJson(withAiToolsLang(guideEndpoint(guide),locale)); const tools=array(result.data); const title=guideTitle(guide,locale); return page(path, `${title} | Collective AI Tools`, guideDescription(guide,locale), `<p><a href="/guides">← ${locale==='zh'?'全部指南':'All guides'}</a></p><h1>${escape(title)}</h1><p>${escape(guideDescription(guide,locale))}</p><ol>${tools.map((tool,i)=>`<li><h2>${i+1}. <a href="${escape(toolLink(tool))}">${escape(tool.name)}</a></h2><p>${escape(clean(tool.description))}</p><p>${escape(names(tool.pricing,locale,translatePricing))}</p></li>`).join('')}</ol>` + heading(locale==='zh'?'更多指南':'More guides', GUIDES.filter(g=>g.slug!==guide.slug).map(g=>`<p><a href="/guides/${g.slug}">${escape(guideTitle(g,locale))}</a></p>`).join('')), listStructuredData(title,path,tools.map(tool=>({name:tool.name,path:guideItemLink(guide,tool)})))); }
    if (path === '/mcp-tester') return page(path, 'MCP Endpoint Tester | Collective AI Tools', 'Test a Streamable HTTP MCP endpoint and generate Claude Desktop and Cursor configs.', '<h1>MCP endpoint tester</h1><p>Paste a Streamable HTTP MCP URL. We run initialize + tools/list, then generate Claude Desktop and Cursor configs.</p>');
    if (path === '/llms-validator') return page(path, 'llms.txt Validator | Collective AI Tools', 'Validate llms.txt structure: H1, summary, sections and markdown links.', '<h1>llms.txt validator</h1><p>Check your llms.txt the way agents read it.</p>');
    if (path === '/stacks') return page(path, 'Starter Stacks | Collective AI Tools', 'Curated AI starter stacks with pricing checked.', '<h1>Starter stacks</h1><p><a href="/stacks/zero-dollar-oss-coding">The $0 open-source coding stack</a></p><p><a href="/stacks/claude-mcp-starter-pack">Claude Desktop MCP starter pack</a></p>');
    if (path.startsWith('/stacks/')) { const slug=path.split('/')[2]; const stacks={'zero-dollar-oss-coding':['The $0 open-source coding stack','Ollama, Continue, Keploy, LangChain and ComfyUI — no card, no trial clock.'],'claude-mcp-starter-pack':['Claude Desktop MCP starter pack','Collective MCP first, then GitHub, filesystem, PostgreSQL and browser automation MCP servers.']}; const st=stacks[slug]; if(!st) return failure(path,404); return page(path, `${st[0]} | Collective AI Tools`, st[1], `<h1>${st[0]}</h1><p>${st[1]}</p>`); }
    if (path === '/blog') return blogIndexPage();
    if (path.startsWith('/blog/')) return blogPostPage(path.split('/')[2]);
    if (path === '/about') return aboutPage();
    if (path === '/faq') return faqPage();
    if (path === '/agents') return agentsPage();
    const info = INFO_PAGES.find(item => item.path === path);
    if (info) return infoPage(info);
    if (path === '/badge')
      return page(
        '/badge',
        'Get your badge | Collective AI Tools',
        'Claim a Featured on Collective AI Tools badge for your tool or MCP server, plus a Top Tools widget for blogs.',
        '<h1>Get your badge</h1><p>Listed here? Put the cat on your site or README. Dark and light badges in HTML or Markdown, updating with real pricing and leaderboard rank.</p><p><a href="/submit">Submit a tool</a> or <a href="/leaderboard">see the leaderboard</a>.</p>',
        [breadcrumbJsonLd([{ name: 'Badge', path: '/badge' }])]
      );
    if (path === '/') {
      const [tools, mcp, prompts, skills, repos, stats] = await Promise.all([
        getJson(withAiToolsLang('/api/ai-tools?limit=6&sort=popular', locale)),
        getJson(withAiToolsLang('/api/mcp?limit=6&sort=popular', locale)).catch(() => null),
        getJson('/api/prompts?limit=6&sort=rating&slim=1').catch(() => null),
        getJson('/api/skills').catch(() => null),
        getJson('/api/trending-repos').catch(() => null),
        getJson('/api/stats').catch(() => null),
      ]);
      const counts =
        typeof stats?.aiTools === 'number' && typeof stats?.mcpServers === 'number'
          ? `<p>The index currently lists ${stats.aiTools.toLocaleString('en-US')} AI tools and ${stats.mcpServers.toLocaleString('en-US')} MCP servers.</p>`
          : '';
      return page(
        path,
        'Collective AI Tools — Open Index of AI Tools & MCP Servers',
        HOME_DESCRIPTION,
        '<h1>Find AI tools actually worth using</h1><p>Collective AI Tools is the open index of AI tools and MCP servers. Pricing tags are checked during community review, and rank is never for sale.</p>' +
          counts +
          heading('What pricing checked means', '<p>Contributors declare Free, Freemium, Paid, or Open Source, and reviewers check the tag against the live product before merge. Confirm current plans with the provider.</p>') +
          heading('AI tool guides', GUIDES.map(g=>`<p><a href="/guides/${g.slug}">${escape(guideTitle(g,locale))}</a></p>`).join('')) +
          heading(
            'Tools',
            cards(array(tools.data), toolLink, locale) +
              '<a href="/tools">Browse all tools</a>'
          ) +
          optionalCards('MCP servers', mcp?.data, mcpLink, locale) +
          optionalCards('Prompts', prompts?.prompts, () => '/prompts', locale) +
          optionalCards('Skills', skills?.data, item => safeUrl(item.repo), locale) +
          optionalCards('Trending repositories', repos?.data, item => safeUrl(item.link), locale),
        homeStructuredData()
      );
    }
    if (path === '/tools' || path === '/mcp-catalog') {
      const isTool = path === '/tools';
      const category =
        isTool && typeof query.category === 'string' ? query.category.trim() : '';
      // SSR renders only the first page (tools 48, MCP 20 = client page size).
      // Fetching the whole catalog (limit=5000, ~1.6MB/7s+) timed out SSR;
      // the client refetches for filtering/pagination after hydration.
      const categorySlug = category
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const result = await getJson(
        isTool
          ? withAiToolsLang(`/api/ai-tools?limit=48${category ? `&category=${encodeURIComponent(categorySlug)}` : ''}`, locale)
          : withAiToolsLang('/api/mcp?limit=20', locale)
      );
      const allItems = array(result.data);
      const items = category
        ? allItems.filter(item =>
            (item.categories ?? []).some(
              entry => (typeof entry === 'string' ? entry : entry?.name) === category
            )
          )
        : allItems;
      if (category && items.length === 0) return failure(path, 404);
      const total =
        typeof result.pagination?.total === 'number'
          ? result.pagination.total
          : items.length;
      const pagePath = category
        ? `/tools?category=${encodeURIComponent(category)}`
        : path;
      const title = category
        ? `${category} AI Tools`
        : isTool
          ? 'AI Tools Directory'
          : 'MCP Servers Catalog';
      const description = category
        ? `Browse ${total} ${category} AI tools with pricing tiers checked during community review. No pay-to-rank.`
        : isTool
          ? 'Browse the open index of AI tools by category and pricing tier. Community curated, pricing checked, no pay-to-rank.'
          : 'Browse Model Context Protocol servers and clients for Claude, Cursor, Codex, and other AI agents, with authors, categories, and GitHub stars.';
      return page(
        pagePath,
        `${title} | Collective AI Tools`,
        description,
        `<h1>${escape(title)}</h1><p>${escape(description)}</p>${cards(items, isTool ? toolLink : mcpLink, locale)}`,
        listStructuredData(
          title,
          pagePath,
          items.slice(0, 100).map(item => ({
            name: item.name,
            path: isTool ? toolLink(item) : mcpLink(item),
          }))
        )
      );
    }
    if (path === '/prompts') {
      // First page of 10 only, Fabric-first sorted server-side; the Fabric
      // count comes from a limit=1 source-filtered total.
      const [result, fabricResult] = await Promise.all([
        getJson('/api/prompts?limit=10&page=1&sort=fabric'),
        getJson('/api/prompts?limit=1&source=fabric').catch(() => null),
      ]);
      const all = array(result.prompts);
      const total = typeof result.total === 'number' ? result.total : all.length;
      const fabricCount = typeof fabricResult?.total === 'number' ? fabricResult.total : all.filter(prompt => prompt?.source === 'fabric').length;
      return page(
        path,
        'Community AI Prompts | Collective AI Tools',
        'Discover, rate, and share AI prompts for coding, writing, and productivity.',
        `<h1>Prompts Library</h1><p>${total.toLocaleString('en-US')} prompts — Fabric first (${fabricCount.toLocaleString('en-US')} Fabric patterns), then ranked by community votes.</p>${all
          .slice(0, 10)
          .map(prompt =>
            heading(
              prompt.title,
              `<p>${escape(clean(prompt.description || prompt.content || '').slice(0, 300))}</p>`
            )
          )
          .join('')}`
      );
    }
    if (path === '/skills') {
      const result = await getJson('/api/skills');
      return page(
        path,
        'Agent Skills Marketplace | Collective AI Tools',
        'Discover agent skills for AI coding tools and development workflows.',
        `<h1>Agent Skills Marketplace</h1><p>Agent skills for AI coding tools and development workflows.</p>${cards(array(result.data), item => safeUrl(item.repo))}`,
        listStructuredData(
          'Agent Skills Marketplace',
          path,
          array(result.data).slice(0, 100).map(item => ({ name: item.name, url: safeUrl(item.repo) }))
        )
      );
    }
    if (path === '/trending') {
      const result = await getJson('/api/trending-repos');
      return page(
        path,
        'Trending AI Repos, Models & Datasets | Collective AI Tools',
        'Daily trending AI repositories on GitHub plus Hugging Face models and datasets ranked by trending score, downloads, and likes.',
        `<h1>Trending AI Repos, Models &amp; Datasets</h1><p>Daily GitHub repositories and Hugging Face models and datasets, ranked by real trending signals.</p>${cards(array(result.data), item => safeUrl(item.link))}`,
        listStructuredData(
          'Trending AI Repos, Models & Datasets',
          path,
          array(result.data).slice(0, 100).map(item => ({ name: item.name ?? item.title, url: safeUrl(item.link) }))
        )
      );
    }
    if (path === '/leaderboard') {
      const result = await getJson(withAiToolsLang('/api/ai-tools/leaderboard', locale));
      if (result.metric !== 'votes')
        throw new Error('Invalid leaderboard');
      const tools = array(result.data);
      return page(
        path,
        'AI Tools Leaderboard — Community Votes, No Pay-to-Rank | Collective AI Tools',
        'AI tools ranked by signed-in community votes. No pay-to-rank, no seeded scores, vote totals intentionally hidden.',
        '<h1>Top voted tools</h1><p>Ranked by signed-in community votes. Rank is never for sale and vote totals are intentionally hidden. Sign in to cast yours.</p>' +
          (tools.length
            ? `<ol>${tools.map(tool => `<li>Rank ${escape(tool.rank)}: <a href="${escape(toolLink(tool))}">${escape(tool.name)}</a><p>${escape(clean(tool.description))}</p></li>`).join('')}</ol>`
            : '<h2>The leaderboard is warming up</h2><p>Tools will appear once people start voting.</p>'),
        listStructuredData(
          'AI Tools Leaderboard',
          path,
          tools.map(tool => ({ name: tool.name, path: toolLink(tool), rank: tool.rank }))
        )
      );
    }
    return failure(path, 404);
  } catch (error) {
    if (
      error.status === 404 &&
      (path.startsWith('/tools/') || path.startsWith('/mcp-catalog/'))
    )
      return failure(path, 404);
    // Upstream unavailable (e.g. backend rate limit on shared serverless
    // egress): serve a degraded 200 shell with real metadata instead of
    // 503. The React tree still renders and the browser fetches data from
    // the visitor's own IP, so listings and the cat board populate.
    const meta = PAGES.find(item => item.path === path);
    const title =
      path === '/'
        ? 'Collective AI Tools — Open Index of AI Tools & MCP Servers'
        : `${meta?.name ?? 'Collective AI Tools'} | Collective AI Tools`;
    const description = path === '/' ? HOME_DESCRIPTION : (meta?.description ?? HOME_DESCRIPTION);
    return {
      ...page(
        path,
        title,
        description,
        `<h1>${escape(meta?.name ?? 'Find AI tools actually worth using')}</h1><p>${escape(description)}</p><p>Listings are loading…</p>`
      ),
      degraded: true,
    };
  }
}

export function renderDocument(template, data) {
  if (
    !template.includes('<div id="root"></div>') ||
    !template.includes('</head>')
  )
    throw new Error('Invalid app shell');
  const url = SITE + data.path;
  const locale = data.locale ?? 'en';
  const basePath = data.basePath ?? parseLocalePath(data.path.split('?')[0]).path;
  const alternates = alternateLinks(SITE, basePath + (data.path.includes('?') ? `?${data.path.split('?')[1]}` : ''))
    .map(([hreflang, href]) => `<link rel="alternate" hreflang="${hreflang}" href="${escape(href)}">`).join('');
  const ogLocales = `<meta property="og:locale" content="${localeByCode(locale).ogLocale}">` +
    LOCALES.filter(l => l.code !== locale).map(l => `<meta property="og:locale:alternate" content="${l.ogLocale}">`).join('');
  const articleMeta = data.article
    ? `<meta property="article:published_time" content="${escape(data.article.published)}"><meta property="article:author" content="${escape(data.article.author)}">${(data.article.tags ?? []).map(tag => `<meta property="article:tag" content="${escape(tag)}">`).join('')}`
    : '';
  const metadata = `<title>${escape(data.title)}</title><meta name="description" content="${escape(data.description)}"><link rel="canonical" href="${escape(url)}"><meta property="og:type" content="${escape(data.type || 'website')}"><meta property="og:site_name" content="${escape(SITE_NAME)}"><meta property="og:title" content="${escape(data.title)}"><meta property="og:description" content="${escape(data.description)}"><meta property="og:url" content="${escape(url)}"><meta property="og:image" content="${escape(data.image || OG_IMAGE_URL)}"><meta property="og:image:alt" content="Collective AI Tools — open index of AI tools and MCP servers"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(data.title)}"><meta name="twitter:description" content="${escape(data.description)}"><meta name="twitter:url" content="${escape(url)}"><meta name="twitter:image" content="${escape(data.image || OG_IMAGE_URL)}"><meta name="robots" content="${data.status === 200 ? 'index, follow, max-snippet:-1, max-image-preview:large' : 'noindex, follow'}">${alternates}${ogLocales}${articleMeta}<link rel="alternate" type="application/rss+xml" title="Collective AI Tools Blog" href="${SITE}/blog/rss.xml">`;
  const entities =
    data.status === 200
      ? [...[data.structuredData ?? []].flat(), organizationJsonLd()]
      : [];
  const schema = entities
    .map(
      entity =>
        `<script type="application/ld+json">${JSON.stringify(entity).replace(/</g, '\\u003c')}</script>`
    )
    .join('');
  const lp = p => localizePath(locale, p);
  const nav =
    `<header><a href="${lp('/')}">Collective AI Tools</a><nav aria-label="${escape(t(locale, 'menu'))}"><a href="${lp('/tools')}">${escape(t(locale, 'tools'))}</a><a href="${lp('/mcp-catalog')}">${escape(t(locale, 'mcpServers'))}</a><a href="${lp('/prompts')}">${escape(t(locale, 'typePrompt'))}</a><a href="${lp('/skills')}">${escape(t(locale, 'skills'))}</a><a href="${lp('/leaderboard')}">${escape(t(locale, 'leaderboard'))}</a><a href="${lp('/blog')}">${escape(t(locale, 'blog'))}</a><a href="${lp('/about')}">${escape(t(locale, 'about'))}</a><a href="${lp('/faq')}">${escape(t(locale, 'faq'))}</a><a href="${lp('/submit')}">${escape(t(locale, 'submitTool'))}</a></nav></header>`;
  return template
    .replace(/<html lang="[^"]*">/i, `<html lang="${localeByCode(locale).htmlLang}">`)
    .replace(/<link rel="manifest" href="\/manifest\.webmanifest">/i,
      locale === 'en' ? '<link rel="manifest" href="/manifest.webmanifest">' : `<link rel="manifest" href="/manifest-${locale}.webmanifest">`)
    .replace(/<link\b[^>]*rel=["']alternate["'][^>]*hreflang[^>]*>/gi, '')
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, '')
    .replace(
      /<meta\b[^>]*(?:name|property)=["'](?:description|robots|googlebot|bingbot|og:type|og:site_name|og:title|og:description|og:url|og:image|og:image:alt|twitter:card|twitter:title|twitter:description|twitter:url|twitter:image)["'][^>]*>/gi,
      ''
    )
    .replace('</head>', () => `${metadata}${schema}</head>`)
    .replace('<div id="root"></div>', () =>
      data.reactHtml !== undefined
        ? `<div id="root" data-rendered="react">${data.reactHtml}</div><script id="public-page-data" type="application/json">${JSON.stringify(data.snapshot).replace(/</g, '\\u003c')}</script>`
        : `<div id="root"><div class="public-ssr">${nav}<main>${data.content}</main><footer><a href="${GITHUB_URL}">Open-source frontend on GitHub</a></footer></div></div>`
    );
}
