import { badRequest, notFound } from '../errors.js';
import { noteService } from '../services/note.service.js';

const MAX_CONTENT = 1_000_000;

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw notFound('Note not found');
  return id;
}

function readNote(body = {}) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const content = typeof body.content === 'string' ? body.content : '';
  if (!title) throw badRequest('Title is required');
  if (title.length > 255) throw badRequest('Title must be at most 255 characters');
  if (content.length > MAX_CONTENT) throw badRequest('Note content is too large');
  return { title, content };
}

export const noteController = {
  async list(req, res) {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    res.json({ notes: await noteService.list(req.user.id, q) });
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
};
