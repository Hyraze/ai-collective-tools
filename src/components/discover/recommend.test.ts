import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchRecommendations, fetchRecommendResult, parseRecommendations, parseRecommendResult, searchKeywords } from './recommend';

const fetchMock = vi.mocked(global.fetch);
const json = (body: unknown, ok = true, status = ok ? 200 : 404) =>
  ({ ok, status, json: async () => body }) as Response;

beforeEach(() => fetchMock.mockReset());

describe('parseRecommendations', () => {
  it('accepts data/results/recommendations envelopes and pricing shapes', () => {
    const items = parseRecommendations({
      results: [
        { _id: 'a', name: 'Alpha', description: 'd', pricing: [{ name: 'Free' }], reason: 'fits' },
        { tool: { id: 'b', title: 'Beta', description: 'e' }, pricing: 'Freemium' },
        { name: '' },
        { _id: 'a', name: 'Alpha again', description: 'dup' },
      ],
    });
    expect(items.map((i) => i.title)).toEqual(['Alpha', 'Beta']);
    expect(items[0]).toMatchObject({ pricing: 'Free', href: '/tools/a', reason: 'fits' });
    expect(items[1]).toMatchObject({ pricing: 'Freemium', href: '/tools/b' });
  });
});

describe('parseRecommendResult stack mode', () => {
  it('parses ordered steps with category + nested/flat tools and pricing', () => {
    const result = parseRecommendResult({
      mode: 'stack',
      results: [{ id: 'r1', name: 'Ranked', pricing: 'free', categories: ['video'] }],
      stack: [
        { step: 2, category: 'Video editing', tool: { id: 'b', name: 'Editor', description: 'Cut', pricing: 'freemium' } },
        { step: 1, label: 'Script writing', id: 'a', name: 'Writer', description: 'Write', pricing: 'free', categories: ['writing'] },
        { step: 3, category: 'Voice', type: 'mcp', id: 'm1', name: 'Voice MCP', description: 'Speak' },
        { step: 4, category: 'Broken' },
      ],
    });
    expect(result.mode).toBe('stack');
    expect(result.stack.map((s) => [s.step, s.category, s.item.title, s.item.pricing])).toEqual([
      [1, 'Script writing', 'Writer', 'free'],
      [2, 'Video editing', 'Editor', 'freemium'],
      [3, 'Voice', 'Voice MCP', undefined],
    ]);
    expect(result.stack[2].item.href).toBe('/mcp-catalog/m1');
    expect(result.items[0].title).toBe('Ranked');
  });

  it('degrades to list when stack is missing, single-step, or mode=list', () => {
    const row = { id: 'a', name: 'Alpha', pricing: 'free' };
    expect(parseRecommendResult({ results: [row] })).toMatchObject({ mode: 'list', stack: [] });
    expect(parseRecommendResult({ mode: 'stack', results: [row], stack: [{ category: 'X', tool: row }] }).mode).toBe('list');
    expect(parseRecommendResult({ mode: 'list', results: [row], stack: [{ tool: row }, { tool: { id: 'b', name: 'Beta' } }] }).mode).toBe('list');
  });

  it('fetchRecommendResult keeps every stack step beyond the list limit', async () => {
    fetchMock.mockResolvedValue(json({
      mode: 'stack',
      stack: [1, 2, 3, 4].map((n) => ({ step: n, category: `Stage ${n}`, tool: { id: `t${n}`, name: `Tool ${n}`, pricing: 'free' } })),
    }));
    const result = await fetchRecommendResult('start a channel', 'en', 3);
    expect(result.mode).toBe('stack');
    expect(result.stack).toHaveLength(4);
    expect(result.items).toHaveLength(3);
  });
});

describe('searchKeywords', () => {
  it('strips the ask framing, keeps the job', () => {
    expect(searchKeywords('I want to make faceless videos')).toEqual(['faceless', 'videos']);
    expect(searchKeywords('I want a realistic AI voice')).toEqual(['realistic', 'voice']);
  });
});

describe('fetchRecommendations', () => {
  it('POSTs same-origin /api/recommend with query, locale and limit', async () => {
    fetchMock.mockResolvedValue(
      json({ data: [{ _id: 'a', name: 'Alpha', description: 'd', pricing: [{ name: 'Free' }] }] }),
    );
    const items = await fetchRecommendations('make videos', 'zh', 3);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/recommend',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ query: 'make videos', locale: 'zh', limit: 3 }),
      }),
    );
    expect(items[0].title).toBe('Alpha');
  });

  it('falls back to the existing search API when recommend 404s', async () => {
    fetchMock.mockImplementation(async (url) => {
      const u = String(url);
      if (u === '/api/recommend') return json({ error: 'not found' }, false, 404);
      if (u.includes('/api/ai-tools') && u.includes('search=faceless%20videos')) {
        return json({
          data: [
            { _id: 'v1', name: 'MakeFacelessVideo', description: 'd', url: 'https://x', tags: [], pricing: [{ _id: 'p', name: 'Freemium', slug: 'freemium' }] },
          ],
        });
      }
      return json({ data: [] });
    });
    const items = await fetchRecommendations('I want to make faceless videos', 'en', 3);
    expect(items.map((i) => i.title)).toEqual(['MakeFacelessVideo']);
    expect(items[0].pricing).toBe('Freemium');
  });

  it('falls back when recommend is unreachable', async () => {
    fetchMock.mockImplementation(async (url) => {
      if (String(url) === '/api/recommend') throw new Error('offline');
      return json({
        data: [{ _id: 'c1', name: 'Cursor', description: 'd', url: 'https://x', tags: [] }],
      });
    });
    const items = await fetchRecommendations('I want to code faster', 'en', 3);
    expect(items[0].title).toBe('Cursor');
  });
});
