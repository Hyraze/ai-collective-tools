import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import StackFeedbackPage from './StackFeedbackPage';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: '1', email: 'a@example.com' }, loading: false }),
}));
afterEach(() => cleanup());

describe('StackFeedbackPage', () => {
  it('submits rating and usefulness', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    render(
      <MemoryRouter>
        <StackFeedbackPage />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: '4★' }));
    fireEvent.click(screen.getByRole('button', { name: 'Partly' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }));
    await waitFor(() => expect(screen.getByRole('status')).toBeTruthy());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ rating: 4, useful: 'partly' });
  });
});
