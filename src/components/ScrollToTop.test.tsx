import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScrollToTop from './ScrollToTop';

function Harness() {
  const navigate = useNavigate();
  return (
    <>
      <ScrollToTop />
      <nav>
        <Link to="/blog">Blog</Link>
        <Link to="/terms">Terms</Link>
        <Link to="/?prompt=abc">Prompt modal</Link>
        <Link to="/blog#comments">Comments</Link>
        <button type="button" onClick={() => navigate(-1)}>
          Back
        </button>
      </nav>
      <Routes>
        <Route path="/" element={<p>Home</p>} />
        <Route
          path="/blog"
          element={
            <div>
              <p>Blog page</p>
              <section id="comments">Comments section</section>
            </div>
          }
        />
        <Route path="/terms" element={<p>Terms page</p>} />
      </Routes>
    </>
  );
}

describe('ScrollToTop', () => {
  const scrollTo = vi.fn();
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    scrollTo.mockClear();
    scrollIntoView.mockClear();
    window.scrollTo = scrollTo;
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('scrolls to top when a footer-style link changes the route', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Harness />
      </MemoryRouter>,
    );
    expect(scrollTo).not.toHaveBeenCalled();

    await user.click(screen.getByRole('link', { name: 'Blog' }));
    expect(screen.getByText('Blog page')).toBeInTheDocument();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);

    scrollTo.mockClear();
    await user.click(screen.getByRole('link', { name: 'Terms' }));
    expect(screen.getByText('Terms page')).toBeInTheDocument();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('does not scroll on search-only changes', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Harness />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('link', { name: 'Prompt modal' }));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('scrolls to the hash target instead of the top', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Harness />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('link', { name: 'Comments' }));
    expect(scrollIntoView).toHaveBeenCalled();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('leaves back navigation to browser scroll restoration', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Harness />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('link', { name: 'Blog' }));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    scrollTo.mockClear();

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
