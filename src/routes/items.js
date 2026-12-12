import express, { Router } from 'express';
import fs from 'node:fs/promises';
import { pool } from '../db.js';
import { HttpError, methodNotAllowed } from '../errors.js';
import { createUpload } from '../upload.js';
import { toItem, parseId } from '../items.js';

export function createItemsRouter(uploadsDir) {
  const router = Router();
  const upload = createUpload(uploadsDir);

  const discardUpload = (file) => file ? fs.unlink(file.path).catch(() => {}) : null;

   async function findItem(id) {
    const { rows } = await pool.query('SELECT * FROM items WHERE id = $1', [id]);
    if (rows.length === 0) throw new HttpError(404, `Item with id ${id} not found`);
    return rows[0];
  }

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

    router.route('/items')
    .get(async (req, res) => {
      const { rows } = await pool.query('SELECT * FROM items ORDER BY id');
      res.json(rows.map((row) => toItem(row)));
    })
    .all(methodNotAllowed('GET'));

    router.route('/items/:id')
    .get(async (req, res) => {
      const item = await findItem(parseId(req.params.id));
      res.json(toItem(item));
    })
    .patch(express.json(), async (req, res) => {
      const id = parseId(req.params.id);
      const body = req.body;

      // Тіло має бути JSON-об'єктом
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new HttpError(400, 'Request body must be a JSON object (Content-Type: application/json)');
      }

      const hasName = Object.hasOwn(body, 'name');
      const hasDescription = Object.hasOwn(body, 'description');

      if (!hasName && !hasDescription) {
        throw new HttpError(400, 'Provide at least one of the fields: "name", "description"');
      }

      let name = null;
      if (hasName) {
        if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 255) {
          throw new HttpError(400, 'Field "name" must be a non-empty string (1–255 characters)');
        }
        name = body.name.trim();
      }

      let description = null;
      if (hasDescription) {
        if (typeof body.description !== 'string') {
          throw new HttpError(400, 'Field "description" must be a string');
        }
        description = body.description;
      }

      // COALESCE: якщо поле не передали (null) — лишаємо старе значення
      const { rows } = await pool.query(
        `UPDATE items
            SET name        = COALESCE($1, name),
                description = COALESCE($2, description),
                updated_at  = now()
          WHERE id = $3
      RETURNING *`,
        [name, description, id],
      );

      if (rows.length === 0) throw new HttpError(404, `Item with id ${id} not found`);
      res.json(toItem(rows[0]));
    })
    .all(methodNotAllowed('GET', 'PATCH'));

  

  return router;
}
