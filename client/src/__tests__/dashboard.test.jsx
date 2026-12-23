import { fireEvent, screen, waitFor } from '@testing-library/react';
import { api, ApiError } from '../api.js';
import { toPlainText } from '../components/NoteCard.jsx';
import { IMPORT_BATCH } from '../pages/Dashboard.jsx';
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
      body: [{ title: 'a' }, { title: 'b' }],
    });
    await waitFor(() => expect(api.mock.calls.filter(([p]) => p === '/notes')).toHaveLength(2));
  });

  it('imports exports larger than one batch in sequential batches', async () => {
    const total = IMPORT_BATCH * 2 + 1;
    mockApi({ 'GET /auth/me': { user }, 'GET /notes': { notes: [] }, 'POST /notes/import': (b) => ({ imported: b.length }) });
    renderApp('/');
    await screen.findByText(/No notes yet/);
    const notes = Array.from({ length: total }, (_, i) => ({ title: `n${i}` }));
    fireEvent.change(screen.getByLabelText('Import notes'), { target: { files: [jsonFile(JSON.stringify({ notes }))] } });
    expect(await screen.findByText(`Imported ${total} note(s)`)).toBeInTheDocument();
    const sizes = api.mock.calls.filter(([p]) => p === '/notes/import').map(([, o]) => o.body.length);
    expect(sizes).toEqual([IMPORT_BATCH, IMPORT_BATCH, 1]);
  });

  it('reports which batch failed and how many notes were imported', async () => {
    let calls = 0;
    mockApi({
      'GET /auth/me': { user },
      'GET /notes': { notes: [] },
      'POST /notes/import': (b) => {
        calls += 1;
        if (calls === 2) throw new ApiError(400, 'Note #3: Title is required');
        return { imported: b.length };
      },
    });
    renderApp('/');
    await screen.findByText(/No notes yet/);
    const notes = Array.from({ length: IMPORT_BATCH + 5 }, (_, i) => ({ title: `n${i}` }));
    fireEvent.change(screen.getByLabelText('Import notes'), { target: { files: [jsonFile(JSON.stringify(notes))] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      `Import failed at notes ${IMPORT_BATCH + 1}-${IMPORT_BATCH + 5}: Note #3: Title is required. ${IMPORT_BATCH} note(s) were imported before the error.`,
    );
  });

  it('rejects JSON that is not a list of notes without calling the API', async () => {
    mockApi({ 'GET /auth/me': { user }, 'GET /notes': { notes: [] } });
    renderApp('/');
    await screen.findByText(/No notes yet/);
    fireEvent.change(screen.getByLabelText('Import notes'), { target: { files: [jsonFile('{"foo":1}')] } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Expected a JSON array of notes');
    expect(api).not.toHaveBeenCalledWith('/notes/import', expect.anything());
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
