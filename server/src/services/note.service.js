import sanitizeHtml from 'sanitize-html';
import logger from '../logger.js';
import { notFound } from '../errors.js';
import { noteRepository } from '../repositories/note.repository.js';

// Allowlist matching what the Quill editor produces; strips scripts, handlers, styles.
const SANITIZE_OPTIONS = {
  allowedTags: ['p', 'br', 'strong', 'em', 'u', 's', 'a', 'ol', 'ul', 'li', 'h1', 'h2', 'h3', 'blockquote', 'pre', 'code', 'span'],
  allowedAttributes: { a: ['href', 'target', 'rel'], li: ['data-list'], '*': ['class'] },
  allowedClasses: { '*': ['ql-*'] },
  allowedSchemes: ['http', 'https', 'mailto'],
};

export const sanitize = (html) => sanitizeHtml(html, SANITIZE_OPTIONS);

const toDto = (row) => ({
  id: row.id,
  title: row.title,
  content: row.content,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const noteService = {
  async list(userId, search) {
    return (await noteRepository.list(userId, search)).map(toDto);
  },

  async get(userId, id) {
    const row = await noteRepository.findById(userId, id);
    if (!row) throw notFound('Note not found');
    return toDto(row);
  },

  async create(userId, { title, content }) {
    const id = await noteRepository.create(userId, { title, content: sanitize(content) });
    logger.info({ userId, noteId: id }, 'note.create');
    return this.get(userId, id);
  },

  async update(userId, id, { title, content }) {
    const updated = await noteRepository.update(userId, id, { title, content: sanitize(content) });
    if (!updated) throw notFound('Note not found');
    logger.info({ userId, noteId: id }, 'note.update');
    return this.get(userId, id);
  },

  async remove(userId, id) {
    if (!(await noteRepository.remove(userId, id))) throw notFound('Note not found');
    logger.info({ userId, noteId: id }, 'note.delete');
  },
};
