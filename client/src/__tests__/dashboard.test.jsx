import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toPlainText } from '../components/NoteCard.jsx';
import { mockApi, renderApp, user } from './testUtils.jsx';

jest.mock('../api.js', () => ({ ...jest.requireActual('../api.js'), api: jest.fn() }));

const notes = [
  { id: 1, title: 'Groceries', content: '<p><strong>Milk</strong> and eggs</p>', updatedAt: '2026-02-01T10:00:00Z' },
  { id: 2, title: 'Ideas', content: '', updatedAt: '2026-02-02T10:00:00Z' },
];

describe('Dashboard', () => {
  it('lists the user notes with plain-text previews', async () => {
    mockApi({ 'GET /auth/me': { user }, 'GET /notes': { notes } });
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Groceries' })).toBeInTheDocument();
    expect(screen.getByText('Milk and eggs')).toBeInTheDocument();
    expect(screen.getByText('Empty note')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Groceries/ })).toHaveAttribute('href', '/notes/1');
  });

  it('searches notes via the API', async () => {
    mockApi({ 'GET /auth/me': { user }, 'GET /notes': { notes }, 'GET /notes?q=milk%20run': { notes: [] } });
    renderApp('/');
    await screen.findByText('Groceries');
    await userEvent.type(screen.getByLabelText('Search notes'), 'milk run');
    expect(await screen.findByText('No notes match your search.')).toBeInTheDocument();
  });

  it('toPlainText strips markup without running scripts', () => {
    expect(toPlainText('<p>a<script>window.hacked=1</script><img src=x onerror="window.hacked=1">b</p>')).toBe(
      'awindow.hacked=1b',
    );
    expect(window.hacked).toBeUndefined();
  });
});
