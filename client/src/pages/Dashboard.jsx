import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import NoteCard from '../components/NoteCard.jsx';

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
    try {
      const data = await api('/notes/import', { method: 'POST', body: JSON.parse(await file.text()) });
      setMessage(`Imported ${data.imported} note(s)`);
      setReload((n) => n + 1);
    } catch (err) {
      setError(err instanceof SyntaxError ? 'File is not valid JSON' : err.message);
    }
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
