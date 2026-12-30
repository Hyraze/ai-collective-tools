/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import { useEffect, useRef, useState } from 'react';
import SEO from './SEO';
import { SITE } from '../../ssr/site-content.mjs';
import { breadcrumbJsonLd } from '../../ssr/structured-data.mjs';
import { useLocale } from '../lib/i18n';
// @ts-ignore shared plain-JS module
import { pageMeta } from '../../ssr/i18n.mjs';

export const MCP_ENDPOINT = `${SITE}/mcp`;
export const RECOMMEND_ENDPOINT = `${SITE}/api/recommend`;
export const MCP_REGISTRY_NAME = 'io.github.hanishrao/collective-ai-tools';
export const GLAMA_CONNECTOR_URL = `https://glama.ai/mcp/connectors/${MCP_REGISTRY_NAME}`;
export const GLAMA_BADGE_URL = `${GLAMA_CONNECTOR_URL}/badges/score.svg`;

const SNIPPETS = [
  {
    id: 'claude-code',
    title: 'Claude Code',
    noteKey: 'agentsNoteClaudeCode',
    code: `claude mcp add --transport http collective-ai-tools ${MCP_ENDPOINT}`,
  },
  {
    id: 'cursor',
    title: 'Cursor / Claude Desktop',
    noteKey: 'agentsNoteCursor',
    code: JSON.stringify(
      {
        mcpServers: {
          'collective-ai-tools': { type: 'http', url: MCP_ENDPOINT },
        },
      },
      null,
      2
    ),
  },
  {
    id: 'codex',
    title: 'Codex',
    noteKey: 'agentsNoteCodex',
    code: `[mcp_servers.collective-ai-tools]\nurl = "${MCP_ENDPOINT}"`,
  },
  {
    id: 'curl',
    titleKey: 'anyAgentCurl',
    noteKey: 'agentsNoteCurl',
    code: `curl -s ${MCP_ENDPOINT} \\
  -H 'content-type: application/json' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"recommend_tools","arguments":{"query":"free tool to make faceless videos","limit":5}}}'`,
  },
];

// [tool name, i18n key for its description]
export const MCP_TOOLS = [
  ['recommend_tools', 'mcpToolRecommendTools'],
  ['search_tools', 'mcpToolSearchTools'],
  ['get_tool', 'mcpToolGetTool'],
  ['compare_tools', 'mcpToolCompareTools'],
  ['get_leaderboard', 'mcpToolGetLeaderboard'],
  ['find_mcp_server', 'mcpToolFindMcpServer'],
  ['search_prompts', 'mcpToolSearchPrompts'],
  ['search_skills', 'mcpToolSearchSkills'],
];

function CopyBlock({ title, titleKey, noteKey, code }: { title?: string; titleKey?: string; noteKey: string; code: string }) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);
  return (
    <section className='overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'>
      <div className='flex items-center justify-between gap-3 border-b border-black/8 px-4 py-3 sm:px-5 dark:border-white/8'>
        <div>
          <h3 className='font-black tracking-tight'>{titleKey ? t(titleKey) : title}</h3>
          <p className='text-sm text-zinc-500 dark:text-zinc-400'>{t(noteKey)}</p>
        </div>
        <button
          type='button'
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              setCopied(false);
            }
          }}
          className='shrink-0 rounded-md bg-zinc-950 px-3 py-2 text-sm font-bold text-amber-300 transition-colors hover:bg-zinc-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300'
        >
          {copied ? t('copied') : t('copy')}
        </button>
      </div>
      <pre className='overflow-x-auto bg-zinc-950 px-4 py-4 font-mono text-[13px] leading-relaxed text-amber-100 sm:px-5'>
        <code>{code}</code>
      </pre>
    </section>
  );
}

export default function AgentsPage() {
  const { locale, t } = useLocale();
  const meta = pageMeta(locale, '/agents');
  const [glamaBadgeVisible, setGlamaBadgeVisible] = useState(true);
  const glamaBadgeRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const badge = glamaBadgeRef.current;
    // The badge can 404 before hydration attaches onError; catch that case too.
    if (badge?.complete && badge.naturalWidth === 0) setGlamaBadgeVisible(false);
  }, []);
  return (
    <>
      <SEO
        title={meta?.[0] ?? 'For Agents — Collective MCP Server & API | Collective AI Tools'}
        description={meta?.[1] ?? 'Connect Claude, Cursor, or Codex to the Collective AI Tools index over MCP: search tools with checked pricing, compare tools, find MCP servers, prompts, and skills. Read-only, no auth, cite the listing.'}
        url={`${SITE}/agents`}
        structuredData={[breadcrumbJsonLd([{ name: t('agentsBreadcrumb'), path: '/agents' }])]}
      />
      <div className='mx-auto max-w-3xl px-4 py-10 text-zinc-950 sm:px-6 sm:py-12 dark:text-zinc-50'>
        <div className='flex items-start gap-4'>
          <span
            aria-hidden='true'
            className='flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-zinc-950 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]'
          >
            <img src='/mascot/cat.svg' alt='' width={56} height={56} className='h-full w-full object-contain p-1 [image-rendering:pixelated]' />
          </span>
          <div className='min-w-0'>
            <p className='pixel-label mb-3 inline-flex items-center gap-2 rounded-[3px] bg-zinc-950 px-2.5 py-1 text-[11px] font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
              <span aria-hidden='true' className='h-1.5 w-1.5 bg-amber-400 dark:bg-zinc-950' />
              {t('agentLayer')}
            </p>
            <h1 className='text-4xl font-black tracking-tight sm:text-5xl'>{t('forAgentsTitle')}</h1>
          </div>
        </div>
        <p className='mt-5 text-lg leading-relaxed text-zinc-600 dark:text-zinc-300'>
          {t('agentsLead')}
        </p>
        <p className='mt-4 font-mono text-sm'>
          {t('mcpEndpointLabel')}{' '}
          <code className='rounded bg-amber-100 px-2 py-1 font-bold text-amber-900 dark:bg-amber-400/15 dark:text-amber-200'>
            {MCP_ENDPOINT}
          </code>
        </p>
        <div className='mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-black/10 bg-white px-4 py-3.5 shadow-[4px_4px_0_rgb(23_19_10/0.08)] sm:px-5 dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'>
          <p className='text-sm leading-relaxed text-zinc-600 dark:text-zinc-300'>
            {t('agentsRegistryNote')}{' '}
            <code className='font-mono font-bold text-amber-700 dark:text-amber-300'>{MCP_REGISTRY_NAME}</code>
          </p>
          <a
            className='inline-flex items-center gap-3 font-bold text-amber-700 underline underline-offset-4 dark:text-amber-300'
            href={GLAMA_CONNECTOR_URL}
            target='_blank'
            rel='noopener noreferrer'
          >
            {glamaBadgeVisible && (
              <img
                ref={glamaBadgeRef}
                src={GLAMA_BADGE_URL}
                alt=''
                onError={() => setGlamaBadgeVisible(false)}
                className='h-6 w-auto'
              />
            )}
            <span>{t('viewOnGlama')}</span>
          </a>
        </div>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>{t('agentsConnect')}</h2>
        <div className='mt-4 space-y-4'>
          {SNIPPETS.map(snippet => (
            <CopyBlock key={snippet.id} {...snippet} />
          ))}
        </div>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>{t('agentsToolsHeading')}</h2>
        <ul className='mt-4 overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'>
          {MCP_TOOLS.map(([name, descriptionKey]) => (
            <li key={name} className='border-b border-black/8 px-4 py-3.5 leading-relaxed text-zinc-600 last:border-b-0 sm:px-5 dark:border-white/8 dark:text-zinc-300'>
              <code className='font-mono font-bold text-amber-700 dark:text-amber-300'>{name}</code>
              {' — '}
              {t(descriptionKey)}
            </li>
          ))}
        </ul>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>{t('agentsSubmitHeading')}</h2>
        <p className='mt-4 leading-relaxed text-zinc-600 dark:text-zinc-300'>{t('agentsSubmitText')}</p>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>{t('citationRules')}</h2>
        <ul className='mt-4 list-disc space-y-2 pl-6 leading-relaxed text-zinc-600 marker:text-amber-500 dark:text-zinc-300'>
          <li>{t('citationRule1Before')}<code className='font-mono text-sm'>listing_url</code>{t('citationRule1After')}</li>
          <li>{t('citationRule2')}</li>
          <li>{t('citationRule3')}</li>
          <li>{t('citationRule4')}</li>
        </ul>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>{t('agentsFreeApiHeading')}</h2>
        <p className='mt-4 leading-relaxed text-zinc-600 dark:text-zinc-300'>{t('agentsFreeApiText')}</p>
        <div className='mt-4'>
          <CopyBlock
            title='POST /api/recommend'
            noteKey='agentsFreeApiNote'
            code={`curl -s ${RECOMMEND_ENDPOINT} \\\n  -H 'content-type: application/json' \\\n  -d '{"query":"free tool to make faceless videos"}'`}
          />
        </div>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>{t('agentsApiHeading')}</h2>
        <ul className='mt-4 list-disc space-y-2 pl-6 leading-relaxed text-zinc-600 marker:text-amber-500 dark:text-zinc-300'>
          <li><a className='font-bold text-amber-700 underline underline-offset-4 dark:text-amber-300' href='/openapi.json'>{t('openApiSpec')}</a> {t('agentsApiOpenApiText')}</li>
          <li><a className='font-bold text-amber-700 underline underline-offset-4 dark:text-amber-300' href='/llms.txt'>llms.txt</a> {t('and')} <a className='font-bold text-amber-700 underline underline-offset-4 dark:text-amber-300' href='/llms-full.txt'>llms-full.txt</a> {t('agentsApiLlmsText')}</li>
          <li><a className='font-bold text-amber-700 underline underline-offset-4 dark:text-amber-300' href='/ai-data.json'>ai-data.json</a> {t('agentsApiAiDataText')}</li>
          <li>{t('agentsApiEndpoints')} <code className='font-mono text-sm'>/api/ai-tools</code>, <code className='font-mono text-sm'>/api/mcp</code>, <code className='font-mono text-sm'>/api/prompts</code>, <code className='font-mono text-sm'>/api/skills</code>, <code className='font-mono text-sm'>/api/ai-tools/leaderboard</code>, <code className='font-mono text-sm'>/api/stats</code>.</li>
        </ul>
      </div>
    </>
  );
}
