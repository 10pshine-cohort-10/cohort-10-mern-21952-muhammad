import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api, ApiError } from '../api.js';
import { mockApi, renderApp, user } from './testUtils.jsx';

jest.mock('../api.js', () => ({ ...jest.requireActual('../api.js'), api: jest.fn() }));

const note = { id: 5, title: 'Plan', content: '<p>Step 1</p>', updatedAt: '2026-02-01T10:00:00Z' };

describe('NoteEditor', () => {
  it('creates a note and returns to the dashboard', async () => {
    mockApi({ 'GET /auth/me': { user }, 'POST /notes': { note }, 'GET /notes': { notes: [note] } });
    renderApp('/notes/new');
    await userEvent.type(await screen.findByLabelText('Title'), 'Plan');
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Content'), 'Step 1');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('heading', { name: 'Plan' })).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith('/notes', { method: 'POST', body: { title: 'Plan', content: 'Step 1' } });
  });

  it('loads and updates an existing note', async () => {
    mockApi({ 'GET /auth/me': { user }, 'GET /notes/5': { note }, 'PUT /notes/5': { note }, 'GET /notes': { notes: [] } });
    renderApp('/notes/5');
    const title = await screen.findByLabelText('Title');
    expect(title).toHaveValue('Plan');
    await userEvent.type(title, ' v2');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/notes/5', {
        method: 'PUT',
        body: { title: 'Plan v2', content: '<p>Step 1</p>' },
      }),
    );
  });

  it('shows save errors and stays on the editor', async () => {
    mockApi({ 'GET /auth/me': { user }, 'POST /notes': new ApiError(400, 'Title is required') });
    renderApp('/notes/new');
    await userEvent.type(await screen.findByLabelText('Title'), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
  });

  it('cancel goes back without saving', async () => {
    mockApi({ 'GET /auth/me': { user }, 'GET /notes': { notes: [] } });
    renderApp('/notes/new');
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(await screen.findByText(/No notes yet/)).toBeInTheDocument();
    expect(api).not.toHaveBeenCalledWith('/notes', expect.objectContaining({ method: 'POST' }));
  });

  it('delete needs a second click to confirm', async () => {
    mockApi({ 'GET /auth/me': { user }, 'GET /notes/5': { note }, 'DELETE /notes/5': null, 'GET /notes': { notes: [] } });
    renderApp('/notes/5');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    expect(api).not.toHaveBeenCalledWith('/notes/5', { method: 'DELETE' });
    await userEvent.click(screen.getByRole('button', { name: 'Click again to delete' }));
    expect(await screen.findByText(/No notes yet/)).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith('/notes/5', { method: 'DELETE' });
  });

  it('shows an error for a missing note', async () => {
    mockApi({ 'GET /auth/me': { user }, 'GET /notes/9': new ApiError(404, 'Note not found') });
    renderApp('/notes/9');
    expect(await screen.findByRole('alert')).toHaveTextContent('Note not found');
  });
});
