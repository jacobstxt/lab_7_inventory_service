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