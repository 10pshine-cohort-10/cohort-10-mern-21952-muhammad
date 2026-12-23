import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import NoteCard from '../components/NoteCard.jsx';

// Must not exceed the server's MAX_IMPORT (server/src/controllers/note.controller.js).
export const IMPORT_BATCH = 500;

function readImportFile(text) {
  const parsed = JSON.parse(text);
  const notes = Array.isArray(parsed) ? parsed : parsed?.notes;
  if (!Array.isArray(notes)) throw new Error('Expected a JSON array of notes or { "notes": [...] }');
  return notes;
}

export default function Dashboard() {
  const [notes, setNotes] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    api('/notes')
      .then((data) => setNotes(data.notes))
      .catch((err) => setError(err.message));
  }, [reload]);

  async function handleImport(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setMessage('');
    setError('');
    let imported = 0;
    let range = '';
    try {
      const all = readImportFile(await file.text());
      // Sequential batches so large exports re-import; the server validates every batch.
      for (let i = 0; i < all.length; i += IMPORT_BATCH) {
        const batch = all.slice(i, i + IMPORT_BATCH);
        range = `notes ${i + 1}-${i + batch.length}`;
        imported += (await api('/notes/import', { method: 'POST', body: batch })).imported;
      }
      setMessage(`Imported ${imported} note(s)`);
    } catch (err) {
      if (err instanceof SyntaxError) setError('File is not valid JSON');
      else if (range) setError(`Import failed at ${range}: ${err.message}. ${imported} note(s) were imported before the error.`);
      else setError(err.message);
    }
    if (imported) setReload((n) => n + 1);
  }

  return (
    <>
      <div className="toolbar">
        <h1>My notes</h1>
        <span className="spacer" />
        <a className="button secondary" href="/api/notes/export" download>
          Export
        </a>
        <label className="button secondary">
          Import
          <input type="file" accept="application/json,.json" hidden onChange={handleImport} aria-label="Import notes" />
        </label>
        <Link className="button" to="/notes/new">
          + New note
        </Link>
      </div>
      {message && <p className="success">{message}</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {notes === null && !error && <p className="muted">Loading notes…</p>}
      {notes?.length === 0 && <p className="muted center">No notes yet. Create your first one!</p>}
      <section className="grid">
        {notes?.map((note) => (
          <NoteCard key={note.id} note={note} />
        ))}
      </section>
    </>
  );
}
