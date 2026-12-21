import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import NoteCard from '../components/NoteCard.jsx';

export default function Dashboard() {
  const [notes, setNotes] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
      api(`/notes${qs}`)
        .then((data) => setNotes(data.notes))
        .catch((err) => setError(err.message));
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          placeholder="Search notes…"
          aria-label="Search notes"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Link className="button" to="/notes/new">
          + New note
        </Link>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {notes === null && !error && <p className="muted">Loading notes…</p>}
      {notes?.length === 0 && (
        <p className="muted center">{search ? 'No notes match your search.' : 'No notes yet. Create your first one!'}</p>
      )}
      <section className="grid">
        {notes?.map((note) => (
          <NoteCard key={note.id} note={note} />
        ))}
      </section>
    </>
  );
}
