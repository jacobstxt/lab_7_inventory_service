import { pool } from './db.js';
import { HttpError } from './errors.js';
export function toItem(row, { includePhoto = true } = {}) {
  const item = {
    id: row.id,
    name: row.name,
    description: row.description,
  };
  if (includePhoto) {
    item.photoUrl = row.photo ? `/items/${row.id}/photo` : null;
  }
  item.createdAt = row.created_at;
  item.updatedAt = row.updated_at;
  return item;
}

export function parseId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d{0,9}$/.test(raw) || Number(raw) > 2147483647) {
    throw new HttpError(400, 'Item id must be a positive integer');
  }
  return Number(raw);
}

export async function findItem(id) {
  const { rows } = await pool.query('SELECT * FROM items WHERE id = $1', [id]);
  if (rows.length === 0) throw new HttpError(404, `Item with id ${id} not found`);
  return rows[0];
}

// Middleware: кладе знайдену річ у req.item
export async function loadItem(req, res, next) {
  req.item = await findItem(parseId(req.params.id));
  next();
}
