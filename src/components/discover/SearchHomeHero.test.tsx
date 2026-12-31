import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { SearchHomeHero } from './SearchHomeHero';

const captureEvent = vi.fn();
vi.mock('@/lib/analytics', () => ({ captureEvent: (...a: unknown[]) => captureEvent(...a) }));
const animate = vi.fn(() => ({ pause: vi.fn() }));
vi.mock('animejs', () => ({
  animate: (...args: unknown[]) => animate(...(args as [])),
  stagger: vi.fn(() => 0),
}));

const fetchMock = vi.mocked(global.fetch);
const json = (body: unknown, ok = true, status = ok ? 200 : 404) =>
  ({ ok, status, json: async () => body }) as Response;

function setReducedMotion(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  animate.mockClear(); captureEvent.mockClear();
  setReducedMotion(false);
});

const renderHero = () =>
  render(
    <MemoryRouter>
      <SearchHomeHero />
    </MemoryRouter>,
  );

describe('SearchHomeHero', () => {
  it('first screen: headline, composer, intent chips, blink-only cat (no Hi/tail)', async () => {
    const { container } = renderHero();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tell me the job.');
    expect(screen.getByLabelText('What do you want to do?')).toBeInTheDocument();
    // Outer composer carries the amber focus ring; textarea must not draw a second inner outline.
    expect(screen.getByLabelText('What do you want to do?').className).toContain('focus-visible:outline-none');
    expect(screen.getByLabelText('What do you want to do?').closest('form')?.className).toContain('focus-within:shadow-');
    for (const chip of ['Make video', 'Code faster', 'Write', 'Automate', 'Design', 'Voice']) {
      expect(screen.getByRole('button', { name: chip })).toBeInTheDocument();
    }
    const mascot = container.querySelector('img[src="/mascot/head.webp"]');
    expect(mascot).not.toBeNull();
    // LCP image: eager + high priority, never lazy.
    expect(mascot).toHaveAttribute('loading', 'eager');
    expect(mascot).toHaveAttribute('fetchpriority', 'high');
    expect(container.querySelectorAll('[data-ask-lid]')).toHaveLength(2);
    expect(screen.queryByText(/hi/i)).toBeNull();
    expect(container.innerHTML).not.toMatch(/tail|wave/i);
    await waitFor(() => expect(animate).toHaveBeenCalled());
  });

  it('chip ask posts to /api/recommend, shows pricing badge first, docks composer', async () => {
    fetchMock.mockResolvedValue(
      json({
        data: [
          { _id: 'v1', name: 'MakeFacelessVideo', description: 'Script to video.', pricing: [{ name: 'Freemium' }] },
        ],
      }),
    );
    const { container } = renderHero();
    await userEvent.click(screen.getByRole('button', { name: 'Make video' }));
    expect(await screen.findByText('MakeFacelessVideo')).toBeInTheDocument();
    expect(screen.getByText('Freemium')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/recommend', expect.objectContaining({ method: 'POST' }));
    const docked = container.querySelector('form')?.parentElement;
    expect(docked?.className).toContain('fixed');
    expect(screen.getByText(/Ask a follow-up below/)).toBeInTheDocument();
    expect(captureEvent).toHaveBeenCalledWith('chip_clicked', expect.objectContaining({ intent: 'intentVideo' }));
    expect(captureEvent).toHaveBeenCalledWith('search_submitted', expect.not.objectContaining({ query: expect.anything() }));
    expect(captureEvent).toHaveBeenCalledWith('results_shown', expect.objectContaining({ result_count: 1 }));
  });

  it('broad ask renders a numbered stack timeline with category + pricing', async () => {
    fetchMock.mockResolvedValue(json({
      mode: 'stack',
      results: [],
      stack: [
        { step: 1, category: 'Script writing', tool: { id: 'a', name: 'Writer', description: 'Scripts.', pricing: 'free' } },
        { step: 2, category: 'Video editing', tool: { id: 'b', name: 'Editor', description: 'Cuts.', pricing: 'freemium' } },
      ],
    }));
    const { container } = renderHero();
    await userEvent.type(screen.getByLabelText('What do you want to do?'), 'start a youtube channel{Enter}');
    expect(await screen.findByText('Your stack, step by step')).toBeInTheDocument();
    const stack = container.querySelector('[data-ask-stack]');
    expect(stack?.textContent).toContain('Script writing');
    expect(stack?.textContent).toContain('Video editing');
    expect(screen.getByText('Writer')).toBeInTheDocument();
    expect(screen.getByText('Editor')).toBeInTheDocument();
    expect(stack?.querySelectorAll('li')).toHaveLength(2);
    expect(stack?.textContent).toMatch(/1[\s\S]*2/);
  });

  it('typed ask falls back to search when recommend is not live (404)', async () => {
    fetchMock.mockImplementation(async (url) => {
      const u = String(url);
      if (u === '/api/recommend') return json({}, false, 404);
      return json({
        data: [
          { _id: 'w1', name: 'Wisho', description: 'Free voiceovers.', url: 'https://x', tags: [], pricing: [{ _id: 'p', name: 'Free', slug: 'free' }] },
        ],
      });
    });
    renderHero();
    await userEvent.type(screen.getByLabelText('What do you want to do?'), 'I want a realistic AI voice{Enter}');
    expect(await screen.findByText('Wisho')).toBeInTheDocument();
    expect(screen.getByText('Free')).toBeInTheDocument();
  });

  it('Share answer copies the ?q= link and shows Link copied on the button itself', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    fetchMock.mockResolvedValue(json({
      data: [{ _id: 'v1', name: 'MakeFacelessVideo', description: 'Script to video.', pricing: [{ name: 'Freemium' }] }],
    }));
    renderHero();
    await userEvent.click(screen.getByRole('button', { name: 'Make video' }));
    expect(await screen.findByText('MakeFacelessVideo')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Share answer/ }));
    expect(await screen.findByRole('button', { name: /Link copied/ })).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('?q='));
    // Separate state: the Copy MCP prompt button must not flip to Copied.
    expect(screen.queryByRole('button', { name: /^Copied$/ })).toBeNull();
    expect(captureEvent).toHaveBeenCalledWith('share_answer_clicked', expect.not.objectContaining({ query: expect.anything() }));
  });

  it('prefers-reduced-motion: no anime.js animation runs', async () => {
    setReducedMotion(true);
    fetchMock.mockResolvedValue(json({ data: [] }));
    renderHero();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(animate).not.toHaveBeenCalled();
  });
});
