import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import NoteCard from '../components/NoteCard.jsx';

export default function Dashboard() {
  const [notes, setNotes] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/notes')
      .then((data) => setNotes(data.notes))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <div className="toolbar">
        <h1>My notes</h1>
        <Link className="button" to="/notes/new">
          + New note
        </Link>
      </div>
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
