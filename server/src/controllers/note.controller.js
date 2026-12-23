import { badRequest, notFound } from '../errors.js';
import { noteService } from '../services/note.service.js';

export const MAX_IMPORT = 500;
const MAX_CONTENT = 1_000_000;

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw notFound('Note not found');
  return id;
}

export function readNote(body = {}) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const content = typeof body.content === 'string' ? body.content : '';
  if (!title) throw badRequest('Title is required');
  if (title.length > 255) throw badRequest('Title must be at most 255 characters');
  if (content.length > MAX_CONTENT) throw badRequest('Note content is too large');
  return { title, content };
}

export const noteController = {
  async list(req, res) {
    res.json({ notes: await noteService.list(req.user.id) });
  },

  async get(req, res) {
    res.json({ note: await noteService.get(req.user.id, parseId(req.params.id)) });
  },

  async create(req, res) {
    res.status(201).json({ note: await noteService.create(req.user.id, readNote(req.body)) });
  },

  async update(req, res) {
    res.json({ note: await noteService.update(req.user.id, parseId(req.params.id), readNote(req.body)) });
  },

  async remove(req, res) {
    await noteService.remove(req.user.id, parseId(req.params.id));
    res.status(204).end();
  },

  async exportAll(req, res) {
    const notes = await noteService.exportAll(req.user.id);
    res.attachment('notes-export.json').json({ exportedAt: new Date().toISOString(), notes });
  },

  async importMany(req, res) {
    const notes = Array.isArray(req.body) ? req.body : req.body?.notes;
    if (!Array.isArray(notes)) throw badRequest('Expected a JSON array of notes or { "notes": [...] }');
    if (notes.length > MAX_IMPORT) throw badRequest(`Cannot import more than ${MAX_IMPORT} notes at once`);
    const valid = notes.map((n, i) => {
      try {
        return readNote(n);
      } catch (err) {
        throw badRequest(`Note #${i + 1}: ${err.message}`);
      }
    });
    res.status(201).json({ imported: await noteService.importMany(req.user.id, valid) });
  },
};
