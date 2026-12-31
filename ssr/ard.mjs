import { LOGO_URL, SITE, SITE_NAME, SITE_SUMMARY } from './site-content.mjs';
import { MCP_TOOL_DEFINITIONS, SERVER_INFO } from './mcp.mjs';

// Agentic Resource Discovery (ARD) manifest, served identically at
// /.well-known/ai-catalog.json and /.well-known/ard.json so every reader
// (ARD 1.0, Lighthouse ard-schema, AI Catalog) finds valid JSON instead of
// the SPA shell. One builder = the two paths can never drift.
const entry = (namespace, name, fields) => ({
  identifier: `urn:air:collectiveai.tools:${namespace}:${name}`,
  ...fields,
});

export function buildArdManifest() {
  return JSON.stringify(
    {
      specVersion: '1.0',
      host: {
        displayName: SITE_NAME,
        identifier: 'urn:air:collectiveai.tools',
        documentationUrl: `${SITE}/agents`,
        logoUrl: LOGO_URL,
      },
      entries: [
        entry('mcp', 'collective-ai-tools', {
          displayName: 'Collective AI Tools MCP',
          type: 'application/mcp-server-card+json',
          url: `${SITE}/.well-known/mcp-server-card.json`,
          description:
            'Remote MCP server at https://collectiveai.tools/mcp. Call recommend_tools first with a natural-language job to get real, pricing-checked AI tool and MCP server listings (never invented), including multi-step stacks for broad jobs. Also search_tools, get_tool, compare_tools, get_leaderboard, find_mcp_server, search_prompts and search_skills.',
          version: SERVER_INFO.version,
          capabilities: MCP_TOOL_DEFINITIONS.map(tool => tool.name),
          tags: ['ai-tools', 'mcp', 'recommendations', 'pricing-checked'],
          representativeQueries: [
            'free tool to make faceless videos',
            'best AI tool for meeting notes with checked pricing',
            'I want to start a faceless YouTube channel, what tools do I need?',
            'find an MCP server for Postgres',
          ],
        }),
        entry('api', 'openapi', {
          displayName: 'Collective AI Tools OpenAPI',
          type: 'application/vnd.oai.openapi+json;version=3.1',
          url: `${SITE}/openapi.json`,
          description:
            'OpenAPI 3.1 description of the read-only public JSON API, including POST /api/recommend for natural-language tool recommendations with checked pricing.',
          version: '1.0.0',
          capabilities: ['recommend', 'search', 'leaderboard'],
          tags: ['api', 'openapi', 'ai-tools'],
          representativeQueries: [
            'how do I call the Collective AI Tools recommend API?',
            'what endpoints does the Collective AI Tools API expose?',
          ],
        }),
        entry('docs', 'agents', {
          displayName: 'Collective AI Tools for Agents',
          type: 'text/html',
          url: `${SITE}/agents`,
          description:
            'How to connect Claude, ChatGPT, Cursor or Codex to the Collective AI Tools MCP server, with copy-paste config and citation rules.',
          capabilities: ['mcp-setup', 'documentation'],
          tags: ['agents', 'mcp', 'documentation'],
          representativeQueries: [
            'how do I connect Collective AI Tools MCP to Claude or Cursor?',
            'how should an agent cite Collective AI Tools listings?',
          ],
        }),
        entry('docs', 'llms', {
          displayName: 'Collective AI Tools llms.txt',
          type: 'text/markdown',
          url: `${SITE}/llms.txt`,
          description: `Machine-readable summary of the index for LLM retrieval. ${SITE_SUMMARY}`,
          capabilities: ['llms-txt', 'site-summary'],
          tags: ['llms', 'documentation'],
          representativeQueries: [
            'what is Collective AI Tools and what can agents query?',
            'where are the machine-readable endpoints for Collective AI Tools?',
          ],
        }),
        entry('docs', 'guides', {
          displayName: 'Collective AI Tools Guides',
          type: 'text/html',
          url: `${SITE}/guides`,
          description:
            'Ranked guides by job (video, coding, writing, automation, design, voice), MCP setup by client, and open-source alternatives, with checked pricing.',
          capabilities: ['guides', 'rankings'],
          tags: ['guides', 'ai-tools', 'mcp'],
          representativeQueries: [
            'best AI video tools ranked with pricing',
            'best MCP servers for Cursor',
            'open-source alternatives to Zapier',
          ],
        }),
        entry('docs', 'sitemap', {
          displayName: 'Collective AI Tools Sitemap',
          type: 'application/xml',
          url: `${SITE}/sitemap.xml`,
          description:
            'Sitemap of indexable tool, MCP server, guide and page URLs for crawlers and agents.',
          capabilities: ['sitemap', 'discovery'],
          tags: ['sitemap', 'discovery'],
          representativeQueries: [
            'list the indexable pages on collectiveai.tools',
            'find the canonical URL for a Collective AI Tools listing',
          ],
        }),
      ],
    },
    null,
    2
  );
}

// MCP server card the ARD MCP entry points at (SEP-2127 shape).
export function buildMcpServerCard() {
  return JSON.stringify(
    {
      name: 'io.github.hanishrao/collective-ai-tools',
      title: 'Collective AI Tools MCP',
      version: SERVER_INFO.version,
      description:
        'Recommend real, pricing-checked AI tools and MCP servers for a natural-language job via recommend_tools; search, compare and rank listings from the open Collective AI Tools index.',
      websiteUrl: `${SITE}/agents`,
      remotes: [{ type: 'streamable-http', url: `${SITE}/mcp` }],
    },
    null,
    2
  );
}
