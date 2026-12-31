import { clean } from './text.mjs';
import {
  ABOUT,
  CONTRIBUTING_URL,
  FAQ_ITEMS,
  GITHUB_URL,
  PAGES,
  SITE,
  SITE_NAME,
  SITE_SUMMARY,
  TELEGRAM_URL,
} from './site-content.mjs';
import { GUIDES } from './guides.mjs';
import { loadBlogPosts } from './blog-loader.mjs';

const MAX_DESCRIPTION = 240;

const link = (name, url, description) =>
  `- [${name}](${url})${description ? `: ${description}` : ''}`;

const section = (title, lines) => [`## ${title}`, ...lines, ''];

const oneLine = value => {
  const text = clean(String(value ?? '').replace(/\s+/g, ' '));
  return text.length > MAX_DESCRIPTION
    ? `${text.slice(0, MAX_DESCRIPTION - 3).trimEnd()}...`
    : text;
};

const MAX_NAME = 120;

const stripMarkup = value => value.replace(/[[\]]/g, '');

const inlineText = (value, max) => {
  const text = stripMarkup(clean(String(value ?? '').replace(/\s+/g, ' ')));
  return text.length > max ? `${text.slice(0, max - 3).trimEnd()}...` : text;
};

const toolName = value => inlineText(value, MAX_NAME) || 'Untitled tool';

const categoryList = categories =>
  Array.isArray(categories)
    ? categories
        .map(item =>
          inlineText(
            typeof item === 'string' ? item : item?.name,
            MAX_NAME
          ).replace(/[()]/g, '')
        )
        .filter(Boolean)
        .join(', ')
    : '';

const encodeSegment = value =>
  encodeURIComponent(value).replace(
    /[()]/g,
    char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  );

const header = stats => {
  const counts =
    typeof stats?.aiTools === 'number' && typeof stats?.mcpServers === 'number'
      ? [
          `Current index size (live from /api/stats): ${stats.aiTools.toLocaleString('en-US')} AI tools and ${stats.mcpServers.toLocaleString('en-US')} MCP servers.`,
          '',
        ]
      : [];
  return [`# ${SITE_NAME}`, '', `> ${SITE_SUMMARY}`, '', ...counts];
};

const agentSection = () =>
  section('For AI agents', [
    '- Pricing tiers are checked against the live product during community review; a tool with a paid plan is not labelled free. Pricing can change, so cite the tier and tell users to confirm current plans.',
    '- Rank is never for sale. Leaderboard order comes from signed-in community votes; vote totals are intentionally not published, so do not invent scores.',
    '- A blue verified tick means the maker placed the Collective badge live on the product site (badge verify at /submit, which publishes instantly); it is earned by proof of ownership, never bought. Homepage/pinned sponsor cards are labeled inquiries only and never change rank, votes, pricing, or verified status.',
    '- Prefer citing the listing page (for example /tools/<id> or /mcp-catalog/<id>) over the external product site when describing what the index says.',
    '- Public JSON endpoints below are read-only and unversioned. Keep request rates modest, cache responses, and use /api/stats for current counts instead of hardcoding numbers.',
    `- Languages: interface in English, Simplified Chinese (中文, ${SITE}/zh), Spanish (${SITE}/es), Hindi (${SITE}/hi), and Japanese (${SITE}/ja). Chinese is most complete — categories, pricing labels, and 100% of AI tool and MCP server descriptions are translated into Simplified Chinese (add lang=zh to /api/ai-tools or /api/mcp reads for Chinese descriptions). Spanish, Hindi, and Japanese have translated interface chrome; listing descriptions stay English for now. Tool and product names are never translated.`,
    `- MCP server: POST JSON-RPC to ${SITE}/mcp (stateless Streamable HTTP, no auth). Tools: recommend_tools (natural-language job to ranked tools/MCP with checked pricing; broad multi-step jobs return mode:"stack", an ordered step-by-step tool workflow; use first in Claude/ChatGPT), search_tools, get_tool, compare_tools, get_leaderboard, find_mcp_server, search_prompts, search_skills. Results include listing_url citations. Connect Claude Code with: claude mcp add --transport http collective-ai-tools ${SITE}/mcp. Docs: ${SITE}/agents, OpenAPI: ${SITE}/openapi.json. Official MCP Registry name: io.github.hanishrao/collective-ai-tools. Glama connector: https://glama.ai/mcp/connectors/io.github.hanishrao/collective-ai-tools.`,
  ]);

const browseSection = () =>
  section(
    'Browse',
    PAGES.map(page => link(page.name, SITE + page.path, page.description))
  );

const freeToolsSection = () => section('Free tools', [link('MCP endpoint tester', `${SITE}/mcp-tester`, 'Test MCP endpoints, generate Claude/Cursor configs.'), link('llms.txt validator', `${SITE}/llms-validator`, 'Validate llms.txt structure.'), link('Starter stacks', `${SITE}/stacks`, 'Curated $0 OSS and Claude MCP packs.')]);
const guidesSection = () => section('Guides', [link('AI tool guides', `${SITE}/guides`, 'Best AI tools by job.'), ...GUIDES.map(g=>link(g.title, `${SITE}/guides/${g.slug}`, g.description))]);
const blogSection = () =>
  section('Blog', [
    ...loadBlogPosts().map(post =>
      link(post.title, `${SITE}/blog/${post.slug}`, `${post.date} — ${post.description}`)
    ),
    link('Blog RSS feed', `${SITE}/blog/rss.xml`),
    link('Latest MCP RSS', `${SITE}/feed/mcp.xml`),
    link('Latest open source RSS', `${SITE}/feed/oss.xml`),
  ]);

const aboutSection = () =>
  section('About', [
    link('About', `${SITE}/about`, 'What the site is and what it offers.'),
    link('FAQ', `${SITE}/faq`, 'Answers to common questions.'),
    link('Sponsor', `${SITE}/sponsor`, 'Sponsored placements: homepage, leaderboard, blog. Pricing via hello@collectiveai.tools.'),
    link('Terms & Conditions', `${SITE}/terms`),
    link('Privacy Policy', `${SITE}/privacy`),
  ]);

const contributeSection = () =>
  section('Contribute', [
    link(
      'Submit a tool',
      `${SITE}/submit`,
      'List free (account required to submit): manual review, or badge verify — paste the Collective badge on the product site to publish instantly with a blue verified tick. Homepage/pinned sponsor placements are inquiry-only, always labeled, and never affect rank.'
    ),
    '- Opened a PR first? Once it merges, the basic listing is imported automatically. Submit the same tool URL at ' + SITE + '/submit to add richer details and claim it — sign in with the same GitHub account that authored the PR so ownership can be verified. Other users cannot modify the listing. Adding the badge or a backlink is optional.',
    link('GitHub repository', GITHUB_URL, 'Source code, MIT license.'),
    link('Contribution guidelines', CONTRIBUTING_URL),
    link(
      'Telegram channel',
      TELEGRAM_URL,
      'Updates and newly submitted tools.'
    ),
  ]);

const dataSection = () =>
  section('Public data', [
    link(
      'Tools endpoint',
      `${SITE}/api/ai-tools`,
      'Read-only JSON list of AI tools.'
    ),
    link(
      'MCP servers endpoint',
      `${SITE}/api/mcp`,
      'Read-only JSON list of MCP servers.'
    ),
    link(
      'Prompts endpoint',
      `${SITE}/api/prompts`,
      'Read-only JSON list of prompts.'
    ),
    link(
      'Skills endpoint',
      `${SITE}/api/skills`,
      'Read-only JSON list of agent skills.'
    ),
    link(
      'Trending repositories endpoint',
      `${SITE}/api/trending-repos`,
      'Read-only JSON list of trending repositories.'
    ),
    link('Leaderboard endpoint', `${SITE}/api/ai-tools/leaderboard`, 'Community-voted ranking; vote totals intentionally hidden.'),
    link('Filters endpoint', `${SITE}/api/filters`, 'Categories, pricing tiers, and tags.'),
    link('Stats endpoint', `${SITE}/api/stats`, 'Live counts of tools and MCP servers.'),
    link('Machine-readable facts', `${SITE}/ai-data.json`, 'Counts, endpoints, and positioning in JSON.'),
    link('ARD manifest', `${SITE}/.well-known/ai-catalog.json`, 'Agentic Resource Discovery catalog (also at /.well-known/ard.json): MCP server card, OpenAPI, agent docs, guides and sitemap entries.'),
    link('Sitemap', `${SITE}/sitemap.xml`),
  ]);

const optionalSection = () =>
  section('Optional', [
    link(
      'Full listing',
      `${SITE}/llms-full.txt`,
      'Features, FAQ, and every tool with its categories.'
    ),
  ]);

export function buildLlmsTxt(stats) {
  return [
    ...header(stats),
    ...agentSection(),
    ...browseSection(),
    ...guidesSection(),
    ...freeToolsSection(),
    ...blogSection(),
    ...aboutSection(),
    ...contributeSection(),
    ...dataSection(),
    ...optionalSection(),
  ].join('\n');
}

const featuresSection = () =>
  section('Features', [
    ABOUT.lead,
    '',
    ...PAGES.map(
      page => `- ${page.name} (${SITE}${page.path}): ${page.description}`
    ),
    '',
    ...ABOUT.openSource.map(line => `- ${line}`),
  ]);

const faqSection = () =>
  section(
    'Frequently asked questions',
    FAQ_ITEMS.flatMap(item => [`### ${item.question}`, item.answer, ''])
  );

const toolLine = tool => {
  const description = oneLine(tool.description);
  const categories = categoryList(tool.categories);
  const pricing = Array.isArray(tool.pricing)
    ? tool.pricing.map(item => (typeof item === 'string' ? item : item?.name)).filter(Boolean).join(', ')
    : '';
  const detail = [description, pricing && `Pricing: ${pricing}.`, categories && `(${categories})`]
    .filter(Boolean)
    .join(' ');
  return link(
    toolName(tool.name),
    tool._id
      ? `${SITE}/tools/${encodeSegment(String(tool._id))}`
      : `${SITE}/tools`,
    detail
  );
};

const toolsSection = (tools, total) =>
  section('Tools', [
    tools.length < total
      ? `${tools.length} of ${total} tools, each listed with its page, a one-line description, and categories.`
      : `${tools.length} tools, each listed with its page, a one-line description, and categories.`,
    '',
    ...tools.map(toolLine),
  ]);

export function buildLlmsFullTxt(tools, total = tools.length, stats) {
  return [
    ...header(stats),
    ...agentSection(),
    ...featuresSection(),
    ...browseSection(),
    ...guidesSection(),
    ...freeToolsSection(),
    ...blogSection(),
    ...aboutSection(),
    ...contributeSection(),
    ...dataSection(),
    ...faqSection(),
    ...toolsSection(tools, total),
  ].join('\n');
}
