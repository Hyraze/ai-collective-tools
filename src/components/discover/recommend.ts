import { aiToolsEndpoint, API_BASE_URL } from '@/lib/api';
import { adaptTool } from './sources';
import type { DiscoverItem } from './types';

/**
 * Ask-the-cat recommendations.
 *
 * Primary: POST {API_BASE_URL}/recommend (same-origin, like every other
 * read in this app) with { query, locale, limit }. The endpoint is new,
 * so the parser accepts the shapes a directory API plausibly returns:
 * an array, or { data | results | recommendations | tools: [...] }, with
 * tool-like rows (name/title, description, pricing as array/string).
 *
 * Fallback: if recommend is not live yet (404) or errors, fall back to
 * the existing search API (GET /api/ai-tools?search=) with the
 * stopwords stripped out of the natural-language question, so the
 * homepage works before the backend ships and degrades gracefully.
 */

export interface Recommendation extends DiscoverItem {
  reason?: string;
}

/** Broad jobs come back as an ordered workflow ("stack"); narrow ones as a ranked list. */
export type RecommendMode = 'list' | 'stack';

export interface StackStep {
  step: number;
  /** Workflow stage for this step, e.g. "Video editing" (falls back to the tool's category). */
  category?: string;
  item: Recommendation;
}

export interface RecommendResult {
  mode: RecommendMode;
  items: Recommendation[];
  stack: StackStep[];
}

type Raw = Record<string, unknown>;

const asRecord = (value: unknown): Raw | null =>
  value && typeof value === 'object' ? (value as Raw) : null;

const str = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

function pricingName(value: unknown): string | undefined {
  if (typeof value === 'string') return str(value);
  if (Array.isArray(value)) {
    for (const entry of value) {
      const name = pricingName(entry);
      if (name) return name;
    }
    return undefined;
  }
  const record = asRecord(value);
  return record ? (str(record.name) ?? str(record.slug) ?? str(record.tier)) : undefined;
}

/** Normalize one recommend row (tool-like, possibly nested under `tool`). */
export function adaptRecommendation(raw: unknown): Recommendation | null {
  const outer = asRecord(raw);
  if (!outer) return null;
  const row = asRecord(outer.tool) ?? asRecord(outer.item) ?? outer;
  const title = str(row.name) ?? str(row.title);
  if (!title) return null;
  const id = str(row._id) ?? str(row.id) ?? str(row.slug) ?? title;
  const pricing =
    pricingName(row.pricing) ?? pricingName(row.pricingTier) ?? pricingName(outer.pricing);
  const categories = Array.isArray(row.categories) ? row.categories : [];
  const category =
    str(categories[0]) ??
    str(asRecord(categories[0])?.name) ??
    str(row.category) ??
    str(asRecord(row.category)?.name) ??
    str(outer.category) ??
    str(asRecord(outer.category)?.name);
  const href =
    str(row.href) ??
    (str(row._id) || str(row.id)
      ? `/${row.type === 'mcp' || outer.type === 'mcp' ? 'mcp-catalog' : 'tools'}/${encodeURIComponent(str(row._id) ?? str(row.id) ?? id)}`
      : undefined) ??
    str(row.url) ??
    str(row.website) ??
    '/tools';
  return {
    id,
    type: 'tool',
    title,
    subtitle: (str(row.tagline) ?? str(row.description) ?? str(row.subtitle) ?? '').replace(/\s+/g, ' '),
    tags: Array.isArray(row.tags) ? row.tags.filter((t): t is string => typeof t === 'string') : [],
    href,
    external: href.startsWith('http'),
    meta: category,
    category,
    pricing,
    logoUrl: str(row.logoUrl) ?? str(row.logo),
    ...(row.badgeVerified === true || row.verified === true || typeof row.verifiedAt === 'string' ? { badgeVerified: true } : {}),
    externalUrl: str(row.website) ?? str(row.url),
    reason: str(outer.reason) ?? str(outer.why) ?? str(row.reason) ?? str(row.why),
  };
}

export function parseRecommendations(payload: unknown): Recommendation[] {
  const record = asRecord(payload);
  const rows = Array.isArray(payload)
    ? payload
    : (record?.data ?? record?.results ?? record?.recommendations ?? record?.tools ?? []);
  if (!Array.isArray(rows)) return [];
  const seen = new Set<string>();
  return rows
    .map(adaptRecommendation)
    .filter((item): item is Recommendation => {
      if (!item || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
}

function adaptStackStep(raw: unknown, index: number): StackStep | null {
  const outer = asRecord(raw);
  if (!outer) return null;
  const item = adaptRecommendation(outer);
  if (!item) return null;
  const nested = asRecord(outer.tool) ?? asRecord(outer.item) ?? asRecord(outer.recommendation);
  const stepValue = outer.step ?? outer.order ?? outer.position;
  const step = typeof stepValue === 'number' && stepValue > 0 ? Math.round(stepValue) : index + 1;
  const category =
    str(outer.category) ??
    str(asRecord(outer.category)?.name) ??
    // A label/title only names the stage when the tool itself is nested;
    // in a flat row it is the tool's own title.
    (nested ? (str(outer.label) ?? str(outer.stage) ?? str(outer.title)) : str(outer.label) ?? str(outer.stage)) ??
    item.category;
  return { step, category, item: { ...item, category: category ?? item.category, meta: category ?? item.meta } };
}

/**
 * Parse a /recommend payload including stack mode:
 * { mode: 'stack', stack: [{ step, category, tool: {...} }], results: [...] }
 * (also accepts `steps`, flat tool rows, and a nested data envelope).
 * A stack with fewer than two usable steps degrades to the normal list.
 */
export function parseRecommendResult(payload: unknown): RecommendResult {
  const record = asRecord(payload);
  const inner = asRecord(record?.data);
  const rawStack = record?.stack ?? record?.steps ?? inner?.stack ?? inner?.steps;
  const stack = (Array.isArray(rawStack) ? rawStack : [])
    .map(adaptStackStep)
    .filter((step): step is StackStep => step !== null)
    .sort((a, b) => a.step - b.step)
    .slice(0, 8)
    .map((step, index) => ({ ...step, step: index + 1 }));
  const items = parseRecommendations(payload);
  const declared = str(record?.mode) ?? str(inner?.mode);
  const mode: RecommendMode =
    stack.length >= 2 && declared !== 'list' ? 'stack' : 'list';
  return {
    mode,
    items: items.length ? items : stack.map((step) => step.item),
    stack: mode === 'stack' ? stack : [],
  };
}

const STOPWORDS = new Set([
  'i', 'me', 'my', 'we', 'you', 'want', 'wants', 'need', 'needs', 'looking', 'look',
  'for', 'to', 'a', 'an', 'the', 'with', 'without', 'that', 'can', 'could', 'please',
  'help', 'make', 'making', 'create', 'creating', 'build', 'building', 'do', 'doing',
  'get', 'find', 'best', 'good', 'great', 'tool', 'tools', 'app', 'apps', 'ai',
  'something', 'anything', 'way', 'ways', 'how', 'what', 'which', 'is', 'are', 'of',
  'in', 'on', 'and', 'or', 'faster', 'better', 'more', 'really', 'just', 'like',
]);

/** "I want to make faceless videos" -> ["faceless", "videos"] */
export function searchKeywords(query: string): string[] {
  const words = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOPWORDS.has(word));
  return [...new Set(words)];
}

async function searchFallback(
  query: string,
  limit: number,
  signal?: AbortSignal,
): Promise<Recommendation[]> {
  const keywords = searchKeywords(query);
  // Try the keyword phrase first, then single keywords (longest first,
  // they carry the intent) until the existing search API returns rows.
  const attempts = [
    keywords.join(' '),
    ...[...keywords].sort((a, b) => b.length - a.length),
  ].filter((attempt, index, all) => attempt && all.indexOf(attempt) === index);
  // Merge attempts (phrase, then single keywords) until the top list is
  // full: an exact phrase often matches one tool, its keywords match more.
  const found: Recommendation[] = [];
  const seen = new Set<string>();
  for (const attempt of attempts.slice(0, 4)) {
    if (found.length >= limit) break;
    const res = await fetch(
      aiToolsEndpoint(
        `${API_BASE_URL}/ai-tools?limit=${limit}&search=${encodeURIComponent(attempt)}`,
      ),
      { signal },
    );
    if (!res.ok) continue;
    const json = await res.json().catch(() => null);
    const rows = Array.isArray(json?.data) ? json.data : [];
    for (const item of rows.map(adaptTool)) {
      if (!seen.has(item.id) && found.length < limit) {
        seen.add(item.id);
        found.push(item);
      }
    }
  }
  return found;
}

export async function fetchRecommendResult(
  query: string,
  locale: string,
  limit = 3,
  signal?: AbortSignal,
): Promise<RecommendResult> {
  try {
    const res = await fetch(`${API_BASE_URL}/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, locale, limit }),
      signal,
    });
    if (res.ok) {
      const result = parseRecommendResult(await res.json().catch(() => null));
      // Stack steps are a workflow, not a top-N list: keep every step.
      if (result.mode === 'stack') return { ...result, items: result.items.slice(0, limit) };
      if (result.items.length) return { ...result, items: result.items.slice(0, limit) };
    }
    // 404 (endpoint not live yet) or any other failure: existing search.
  } catch (error) {
    if (signal?.aborted) throw error;
  }
  return { mode: 'list', items: await searchFallback(query, limit, signal), stack: [] };
}

export async function fetchRecommendations(
  query: string,
  locale: string,
  limit = 3,
  signal?: AbortSignal,
): Promise<Recommendation[]> {
  return (await fetchRecommendResult(query, locale, limit, signal)).items;
}
