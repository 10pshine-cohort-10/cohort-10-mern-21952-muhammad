import pool from '../db.js';

const COLUMNS = 'id, title, content, created_at, updated_at';
const escapeLike = (s) => s.replace(/[\\%_]/g, String.raw`\$&`);

// Every query is scoped by user_id so a user can never touch another user's notes.
export const noteRepository = {
  async list(userId, search) {
    if (search) {
      const like = `%${escapeLike(search)}%`;
      const [rows] = await pool.query(
        `SELECT ${COLUMNS} FROM notes WHERE user_id = ? AND (title LIKE ? OR content LIKE ?) ORDER BY updated_at DESC, id DESC`,
        [userId, like, like],
      );
      return rows;
    }
    const [rows] = await pool.query(
      `SELECT ${COLUMNS} FROM notes WHERE user_id = ? ORDER BY updated_at DESC, id DESC`,
      [userId],
    );
    return rows;
  },

  async findById(userId, id) {
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM notes WHERE id = ? AND user_id = ?`, [id, userId]);
    return rows[0] ?? null;
  },

  async create(userId, { title, content }) {
    const [result] = await pool.query('INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)', [
      userId,
      title,
      content,
    ]);
    return result.insertId;
  },

  async update(userId, id, { title, content }) {
    const [result] = await pool.query('UPDATE notes SET title = ?, content = ? WHERE id = ? AND user_id = ?', [
      title,
      content,
      id,
      userId,
    ]);
    return result.affectedRows > 0;
  },

  async remove(userId, id) {
    const [result] = await pool.query('DELETE FROM notes WHERE id = ? AND user_id = ?', [id, userId]);
    return result.affectedRows > 0;
  },

  async count(userId) {
    const [rows] = await pool.query('SELECT COUNT(*) AS total FROM notes WHERE user_id = ?', [userId]);
    return Number(rows[0].total);
  },
};
