import { Router } from 'express';
import fs from 'node:fs/promises';
import { pool } from '../db.js';
import { HttpError, methodNotAllowed } from '../errors.js';
import { createUpload } from '../upload.js';
import { toItem } from '../items.js';

export function createItemsRouter(uploadsDir) {
  const router = Router();
  const upload = createUpload(uploadsDir);

  const discardUpload = (file) => file ? fs.unlink(file.path).catch(() => {}) : null;

  router.route('/register')
    .post(upload.single('photo'), async (req, res) => {
      const name = typeof req.body?.inventory_name === 'string'
        ? req.body.inventory_name.trim() : '';
      const description = typeof req.body?.description === 'string'
        ? req.body.description : '';

      if (!name || name.length > 255) {
        await discardUpload(req.file);
        throw new HttpError(400, 'Field "inventory_name" is required (1–255 characters)');
      }

      try {
        const { rows } = await pool.query(
          'INSERT INTO items (name, description, photo) VALUES ($1, $2, $3) RETURNING *',
          [name, description, req.file?.filename ?? null],
        );
        const item = toItem(rows[0]);
        res.status(201).location(`/items/${item.id}`).json(item);
      } catch (err) {
        await discardUpload(req.file);
        throw err;
      }
    })
    .all(methodNotAllowed('POST'));

  return router;
}
