import { fireEvent, screen, waitFor } from '@testing-library/react';
import { api } from '../api.js';
import { toPlainText } from '../components/NoteCard.jsx';
import { mockApi, renderApp, user } from './testUtils.jsx';

jest.mock('../api.js', () => ({ ...jest.requireActual('../api.js'), api: jest.fn() }));

const notes = [
  { id: 1, title: 'Groceries', content: '<p><strong>Milk</strong> and eggs</p>', updatedAt: '2026-02-01T10:00:00Z' },
  { id: 2, title: 'Ideas', content: '', updatedAt: '2026-02-02T10:00:00Z' },
];

const jsonFile = (text) => {
  const file = new File([text], 'notes.json', { type: 'application/json' });
  file.text = () => Promise.resolve(text);
  return file;
};

describe('Dashboard', () => {
  it('lists the user notes with plain-text previews', async () => {
    mockApi({ 'GET /auth/me': { user }, 'GET /notes': { notes } });
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Groceries' })).toBeInTheDocument();
    expect(screen.getByText('Milk and eggs')).toBeInTheDocument();
    expect(screen.getByText('Empty note')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Groceries/ })).toHaveAttribute('href', '/notes/1');
    expect(screen.getByRole('link', { name: 'Export' })).toHaveAttribute('href', '/api/notes/export');
  });

  it('imports notes from a JSON file and reloads', async () => {
    mockApi({ 'GET /auth/me': { user }, 'GET /notes': { notes: [] }, 'POST /notes/import': { imported: 2 } });
    renderApp('/');
    await screen.findByText(/No notes yet/);
    fireEvent.change(screen.getByLabelText('Import notes'), {
      target: { files: [jsonFile('{"notes":[{"title":"a"},{"title":"b"}]}')] },
    });
    expect(await screen.findByText('Imported 2 note(s)')).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith('/notes/import', {
      method: 'POST',
      body: { notes: [{ title: 'a' }, { title: 'b' }] },
    });
    await waitFor(() => expect(api.mock.calls.filter(([p]) => p === '/notes')).toHaveLength(2));
  });

  it('reports invalid import files', async () => {
    mockApi({ 'GET /auth/me': { user }, 'GET /notes': { notes: [] } });
    renderApp('/');
    await screen.findByText(/No notes yet/);
    fireEvent.change(screen.getByLabelText('Import notes'), { target: { files: [jsonFile('nope')] } });
    expect(await screen.findByRole('alert')).toHaveTextContent('File is not valid JSON');
  });

  it('toPlainText strips markup without running scripts', () => {
    expect(toPlainText('<p>a<script>window.hacked=1</script><img src=x onerror="window.hacked=1">b</p>')).toBe(
      'awindow.hacked=1b',
    );
    expect(window.hacked).toBeUndefined();
  });
});
