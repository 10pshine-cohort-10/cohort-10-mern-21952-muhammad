import { Link } from 'react-router-dom';

// DOMParser builds an inert document: scripts never run, so this is a safe way to get plain text.
export const toPlainText = (html) => new DOMParser().parseFromString(html || '', 'text/html').body.textContent;

export default function NoteCard({ note }) {
  const preview = toPlainText(note.content).slice(0, 160);
  return (
    <Link to={`/notes/${note.id}`} className="note-card">
      <h2>{note.title}</h2>
      <p>{preview || <span className="muted">Empty note</span>}</p>
      <time dateTime={note.updatedAt}>Updated {new Date(note.updatedAt).toLocaleString()}</time>
    </Link>
  );
}
