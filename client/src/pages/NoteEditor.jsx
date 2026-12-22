import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { api } from '../api.js';

const MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['blockquote', 'code-block', 'link'],
    ['clean'],
  ],
};

export default function NoteEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api(`/notes/${id}`)
      .then(({ note }) => {
        setTitle(note.title);
        setContent(note.content);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = { title, content };
      await (id ? api(`/notes/${id}`, { method: 'PUT', body }) : api('/notes', { method: 'POST', body }));
      navigate('/');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return setConfirmDelete(true);
    try {
      await api(`/notes/${id}`, { method: 'DELETE' });
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <p className="muted">Loading note…</p>;

  return (
    <form className="editor" onSubmit={handleSave}>
      <input
        className="title-input"
        placeholder="Note title"
        aria-label="Title"
        value={title}
        maxLength={255}
        required
        onChange={(e) => setTitle(e.target.value)}
      />
      <ReactQuill theme="snow" value={content} onChange={setContent} modules={MODULES} placeholder="Write something…" />
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions">
        {id && (
          <button type="button" className="danger" onClick={handleDelete}>
            {confirmDelete ? 'Click again to delete' : 'Delete'}
          </button>
        )}
        <span className="spacer mt-5" />
        <button type="button" className="secondary" onClick={() => navigate('/')}>
          Cancel
        </button>
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  );
}
