import { aiToolsEndpoint, type AITool, type MCPServer } from '@/lib/api';
import { isBadgeVerified } from '@/components/listing/VerifiedTick';
import type { DiscoverItem, DiscoverType } from './types';
import { toolPath } from '@/lib/toolDetails';
import {
  fetchHuggingFaceTrending,
  formatParameters,
  huggingFaceTask,
  type HuggingFaceItem,
  type HuggingFaceKind,
} from '@/lib/huggingFaceTrending';

type McpRaw = MCPServer;
interface PromptRaw { _id: string; title: string; description?: string; content?: string; tags?: string[]; source?: string; rating?: number; createdAt?: string; userId?: { _id: string; name: string } }
interface SkillRaw { id: string; name: string; description: string; repo: string; tags?: string[]; category?: string; stars?: number; isOfficial?: boolean; logoUrl?: string }
interface RepoRaw { title: string; link: string; description: string; language?: string; stars?: string; isoDate?: string }

function clean(text?: string): string {
  return (text ?? '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
}

export function adaptTool(t: AITool): DiscoverItem {
  return { id: t._id, type: 'tool', title: t.name, subtitle: clean(t.tagline || t.description), ...(isBadgeVerified(t) ? { badgeVerified: true } : {}), tags: t.tags ?? [], href: toolPath(t._id), external: false, meta: t.categories?.[0]?.name, pricing: t.pricing?.[0]?.name, category: t.categories?.[0]?.name, logoUrl: t.logoUrl, externalUrl: t.website ?? t.url, createdAt: t.addedDate };
}

export function adaptMcp(m: McpRaw): DiscoverItem {
  const slug = m.id ?? m._id;
  return { id: slug, type: 'mcp', title: m.name, subtitle: clean(m.description), tags: m.tags ?? [], href: `/mcp-catalog/${slug}`, external: false, meta: m.categories?.[0]?.name, category: m.categories?.[0]?.name, logoUrl: m.logoUrl, externalUrl: m.githubUrl ?? m.url, stars: m.stars, createdAt: m.addedDate, ...(m.isOfficial ? { verified: true } : {}), ...(isBadgeVerified(m) ? { badgeVerified: true } : {}) };
}

export function adaptPrompt(p: PromptRaw): DiscoverItem {
  const curated = p.source === 'anthropic' || p.source === 'fabric';
  // Slim list rows carry no content (homepage payload); the prompt object
  // is only attached when full content is present, so the /prompts modal
  // opens instantly from state or deep-link fetches the single prompt.
  const prompt = p.content
    ? { _id: p._id, title: p.title, description: p.description, content: p.content, tags: p.tags ?? [], source: p.source ?? 'user', rating: p.rating ?? 0, createdAt: p.createdAt, userId: p.userId }
    : undefined;
  const tags = (p.tags ?? []).filter((tag) => !/^(fabric|ai|system|anthropic|prompt)$/i.test(tag.trim()));
  return { id: p._id, type: 'prompt', title: p.title, subtitle: clean(p.description ?? p.content?.slice(0, 120)), tags, href: `/prompts?prompt=${encodeURIComponent(p._id)}`, external: false, meta: tags[0], createdAt: p.createdAt, ...(prompt ? { prompt } : {}), ...(curated ? { verified: true } : {}) };
}

export function adaptSkill(s: SkillRaw): DiscoverItem {
  return { id: s.id, type: 'skill', title: s.name, subtitle: clean(s.description), tags: s.tags ?? [], href: s.repo, external: true, meta: s.category, category: s.category, logoUrl: s.logoUrl, externalUrl: s.repo, stars: s.stars, ...(s.isOfficial ? { verified: true } : {}) };
}

export function adaptRepo(r: RepoRaw): DiscoverItem {
  return { id: r.link, type: 'repo', title: r.title, subtitle: clean(r.description), tags: r.language && r.language !== 'Unknown' ? [r.language] : [], href: r.link, external: true, meta: r.language, category: r.language, externalUrl: r.link, createdAt: r.isoDate, stars: r.stars ? Number(String(r.stars).replace(/[^0-9.]/g, '')) || undefined : undefined };
}

export function adaptHuggingFace(item: HuggingFaceItem, kind: HuggingFaceKind): DiscoverItem {
  const task = huggingFaceTask(item);
  const license = item.licenses?.[0];
  // Subtitle carries only what the stat pills don't: task, library, likes.
  // Params/downloads/license live in the pills, never repeated left.
  const detail = [task, item.library, item.likes ? `${item.likes.toLocaleString()} likes` : undefined]
    .filter(Boolean)
    .join(' · ');
  const human = (tag: string): string | undefined => {
    const [key, ...rest] = tag.split(':'); const v = rest.join(':');
    if (key === 'size_categories') return `${v.replace('<n<', '–').replace(/^n</, '<').replace(/>n$/, '+')} rows`;
    if (key === 'format') return v === 'parquet' ? 'Parquet' : v.toUpperCase();
    if (key === 'modality') return v.toUpperCase();
    if (key === 'library') return v;
    return undefined;
  };
  const usefulTags = (item.tags ?? []).map(human).filter((tag): tag is string => Boolean(tag));
  const compact = (n?: number) => n === undefined ? undefined : Intl.NumberFormat('en', { notation: 'compact' }).format(n);
  const statPills = [formatParameters(item.parameters), item.downloads_30d ? `${compact(item.downloads_30d)} dl` : undefined, license, ...usefulTags].filter((x): x is string => Boolean(x));
  return {
    id: item.id,
    type: kind === 'models' ? 'model' : 'dataset',
    title: item.id,
    subtitle: detail,
    tags: usefulTags,
    stats: statPills.slice(0, 4),
    href: item.url,
    external: true,
    meta: task ?? (kind === 'models' ? 'Hugging Face model' : 'Hugging Face dataset'),
    category: task,
    externalUrl: item.url,
    createdAt: item.created_at,
  };
}

async function getJson(url: string, signal: AbortSignal): Promise<any> {
  // aiToolsEndpoint adds lang=zh on zh pages for ai-tools/MCP reads only;
  // search/browse for every other source passes through unchanged.
  const res = await fetch(aiToolsEndpoint(url), { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const SEARCH_LIMIT = 5;
const BROWSE_LIMIT = 6;
const enc = encodeURIComponent;

export type SortKey = 'popular' | 'newest';

export interface BrowseResult {
  items: DiscoverItem[];
  /** Total available in this category (not just the previewed page). */
  total: number;
  hasMore: boolean;
}

export interface Source {
  type: DiscoverType;
  label: string;
  seeAllHref: string;
  /** Fetch only when its homepage chip is selected (external CDN sources). */
  lazy?: boolean;
  searchItems(query: string, signal: AbortSignal): Promise<DiscoverItem[]>;
  browseItems(signal: AbortSignal, sort: SortKey, page?: number, limit?: number): Promise<BrowseResult>;
}

export const SOURCES: Source[] = [
  {
    type: 'tool', label: 'Tools', seeAllHref: '/tools',
    async searchItems(q, signal) {
      const j = await getJson(`/api/ai-tools?limit=${SEARCH_LIMIT}&search=${enc(q)}`, signal);
      return (j.data ?? []).map(adaptTool);
    },
    async browseItems(signal, sort, page = 1, limit = BROWSE_LIMIT) {
      const s = sort === 'newest' ? 'newest' : 'popular';
      const j = await getJson(`/api/ai-tools?limit=${limit}&page=${page}&sort=${s}`, signal);
      const items = (j.data ?? []).map(adaptTool);
      const total = j.pagination?.total ?? items.length;
      return { items, total, hasMore: j.pagination?.totalPages ? page < j.pagination.totalPages : page * limit < total };
    },
  },
  {
    type: 'mcp', label: 'MCP Servers', seeAllHref: '/mcp-catalog',
    async searchItems(q, signal) {
      const j = await getJson(`/api/mcp?limit=${SEARCH_LIMIT}&search=${enc(q)}`, signal);
      return (j.data ?? []).map(adaptMcp);
    },
    async browseItems(signal, sort, page = 1, limit = BROWSE_LIMIT) {
      const s = sort === 'newest' ? 'newest' : 'popular';
      const j = await getJson(`/api/mcp?limit=${limit}&page=${page}&sort=${s}`, signal);
      const items = (j.data ?? []).map(adaptMcp);
      const total = j.pagination?.total ?? items.length;
      return { items, total, hasMore: j.pagination?.totalPages ? page < j.pagination.totalPages : page * limit < total };
    },
  },
  {
    type: 'prompt', label: 'Prompts', seeAllHref: '/prompts',
    async searchItems(q, signal) {
      const j = await getJson(`/api/prompts?limit=${SEARCH_LIMIT}&search=${enc(q)}&slim=1`, signal);
      return (j.prompts ?? []).map(adaptPrompt);
    },
    async browseItems(signal, sort, page = 1, limit = BROWSE_LIMIT) {
      const s = sort === 'newest' ? 'newest' : 'rating';
      const j = await getJson(`/api/prompts?limit=${limit}&page=${page}&sort=${s}&slim=1`, signal);
      const items = (j.prompts ?? []).map(adaptPrompt);
      const total = j.total ?? items.length;
      return { items, total, hasMore: j.totalPages ? page < j.totalPages : page * limit < total };
    },
  },
  {
    type: 'skill', label: 'Skills', seeAllHref: '/skills',
    async searchItems(q, signal) {
      const j = await getJson(`/api/skills?q=${enc(q)}`, signal);
      return (j.data ?? []).slice(0, SEARCH_LIMIT).map(adaptSkill);
    },
    async browseItems(signal, sort, page = 1, limit = BROWSE_LIMIT) {
      const j = await getJson('/api/skills', signal);
      const all = (j.data ?? []).map(adaptSkill);
      if (sort === 'popular') all.sort((a: DiscoverItem, b: DiscoverItem) => (b.stars ?? 0) - (a.stars ?? 0));
      return { items: all.slice((page - 1) * limit, page * limit), total: all.length, hasMore: page * limit < all.length };
    },
  },
  {
    type: 'repo', label: 'Trending Repos', seeAllHref: '/trending',
    async searchItems(q, signal) {
      const j = await getJson('/api/trending-repos', signal);
      const ql = q.toLowerCase();
      return (j.data ?? []).map(adaptRepo)
        .filter((i: DiscoverItem) => i.title.toLowerCase().includes(ql) || i.subtitle.toLowerCase().includes(ql))
        .slice(0, SEARCH_LIMIT);
    },
    async browseItems(signal, sort, page = 1, limit = BROWSE_LIMIT) {
      const j = await getJson('/api/trending-repos', signal);
      const all = (j.data ?? []).map(adaptRepo);
      if (sort === 'popular') all.sort((a: DiscoverItem, b: DiscoverItem) => (b.stars ?? 0) - (a.stars ?? 0));
      return { items: all.slice((page - 1) * limit, page * limit), total: all.length, hasMore: page * limit < all.length };
    },
  },
  ...(['models', 'datasets'] as const).map((kind): Source => ({
    type: kind === 'models' ? 'model' : 'dataset',
    label: kind === 'models' ? 'Trending Models' : 'Trending Datasets',
    seeAllHref: `/trending?tab=${kind}`,
    lazy: true,
    async searchItems(q, signal) {
      const payload = await fetchHuggingFaceTrending(kind, signal);
      const ql = q.toLowerCase();
      return payload.items
        .map((item) => adaptHuggingFace(item, kind))
        .filter((item) => item.title.toLowerCase().includes(ql) || item.subtitle.toLowerCase().includes(ql))
        .slice(0, SEARCH_LIMIT);
    },
    async browseItems(signal, _sort, page = 1, limit = BROWSE_LIMIT) {
      const payload = await fetchHuggingFaceTrending(kind, signal);
      const all = payload.items.map((item) => adaptHuggingFace(item, kind));
      return { items: all.slice((page - 1) * limit, page * limit), total: all.length, hasMore: page * limit < all.length };
    },
  })),
];
