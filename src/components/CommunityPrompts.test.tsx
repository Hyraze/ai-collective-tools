import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import CommunityPrompts from './CommunityPrompts';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));

function makePrompt(i: number, source = 'fabric') {
  return {
    _id: `${source[0]}${i}`,
    title: `${source[0].toUpperCase()}${source.slice(1)} Prompt ${i + 1}`,
    description: `${source} pattern`,
    content: 'content',
    tags: [source],
    source,
    rating: 0,
    votes: [],
    createdAt: '2026-12-24T00:00:00.000Z',
  };
}

// Server-shaped mock: honors limit/page/source/search/id like the Go API.
function mockApi() {
  const fabric = Array.from({ length: 267 }, (_, i) => makePrompt(i, 'fabric'));
  const anthropic = Array.from({ length: 64 }, (_, i) => makePrompt(i, 'anthropic'));
  const all = [...fabric, ...anthropic, makePrompt(0, 'user')];
  const fetcher = vi.fn(async (url: string) => {
    const params = new URLSearchParams(url.split('?')[1] ?? '');
    const limit = Number(params.get('limit') ?? 10);
    const page = Number(params.get('page') ?? 1);
    let rows = all;
    if (params.get('id')) rows = all.filter((p) => p._id === params.get('id'));
    if (params.get('source')) rows = rows.filter((p) => p.source === params.get('source'));
    if (params.get('search')) {
      const q = params.get('search')!.toLowerCase();
      rows = rows.filter((p) => p.title.toLowerCase().includes(q));
    }
    return {
      ok: true,
      json: async () => ({
        prompts: rows.slice((page - 1) * limit, page * limit),
        total: rows.length,
      }),
    };
  });
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}

describe('CommunityPrompts pagination', () => {
  it('loads only 10 first, then appends the next page on Load more', async () => {
    const fetcher = mockApi();
    render(<CommunityPrompts showHeader={false} />, { wrapper: MemoryRouter });

    expect(await screen.findByText(/332 prompts — Fabric first/)).toBeInTheDocument();
    expect(fetcher).toHaveBeenCalledWith('/api/prompts?limit=10&page=1&sort=fabric');
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(10);
    expect(screen.getByText(/Showing 10 of 332/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Show more prompts' }));
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(20));
    expect(fetcher).toHaveBeenCalledWith('/api/prompts?limit=10&page=2&sort=fabric');
    expect(screen.getByText(/Showing 20 of 332/)).toBeInTheDocument();
  });

  it('searches and filters by source on the server', async () => {
    const fetcher = mockApi();
    render(<CommunityPrompts showHeader={false} />, { wrapper: MemoryRouter });
    await screen.findByText(/332 prompts/);

    await userEvent.click(screen.getByRole('button', { name: 'anthropic' }));
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith('/api/prompts?limit=10&page=1&sort=rating&source=anthropic'),
    );
    expect(await screen.findByText(/64 prompts/)).toBeInTheDocument();
    expect(screen.getByText('Anthropic Prompt 1')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Search prompts'), 'Prompt 2');
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(
        '/api/prompts?limit=10&page=1&sort=rating&search=Prompt+2&source=anthropic',
      ),
    );
  });

  it('deep link fetches just that prompt by id and opens the modal', async () => {
    const fetcher = mockApi();
    const LocationProbe = () => {
      const location = useLocation();
      return <div data-testid="location">{location.pathname + location.search}</div>;
    };
    render(
      <MemoryRouter initialEntries={['/prompts?prompt=a0']}>
        <LocationProbe />
        <CommunityPrompts showHeader={false} />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Anthropic Prompt 1' })).toBeInTheDocument();
    expect(fetcher).toHaveBeenCalledWith('/api/prompts?limit=1&id=a0');
    // List still shows only the first page of 10 behind the modal.
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(10);

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/prompts$/);
  });

  it('opens instantly from router state while the first page is still loading', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    const prompt = {
      _id: 'p1', title: 'Instant Prompt', description: 'desc', content: 'full content here',
      tags: ['x'], source: 'fabric', rating: 3, votes: [], createdAt: '2026-12-24T00:00:00.000Z',
    };
    render(
      <MemoryRouter initialEntries={[{ pathname: '/prompts', search: '?prompt=p1', state: { prompt } }]}>
        <CommunityPrompts showHeader={false} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Instant Prompt' })).toBeInTheDocument();
    expect(screen.getByText('full content here')).toBeInTheDocument();
  });
});
