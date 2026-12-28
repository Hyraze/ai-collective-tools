import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchRecommendations, parseRecommendations, searchKeywords } from './recommend';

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
