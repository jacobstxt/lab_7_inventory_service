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