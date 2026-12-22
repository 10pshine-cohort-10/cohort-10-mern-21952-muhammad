// Quill needs a real browser layout engine; tests use a textarea stand-in.
export default function ReactQuill({ value, onChange }) {
  return <textarea aria-label="Content" value={value} onChange={(e) => onChange(e.target.value)} />;
}
