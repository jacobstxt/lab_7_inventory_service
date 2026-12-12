import express, { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../db.js';
import { HttpError, methodNotAllowed } from '../errors.js';
import { toItem, parseId, findItem } from '../items.js';

export function createItemsRouter(uploadsDir) {
  const router = Router();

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
    .delete(async (req, res) => {
      const id = parseId(req.params.id);

      // RETURNING photo — щоб знати, який файл прибрати з диска
      const { rows } = await pool.query(
        'DELETE FROM items WHERE id = $1 RETURNING photo',
        [id],
      );
      if (rows.length === 0) throw new HttpError(404, `Item with id ${id} not found`);

      if (rows[0].photo) {
        await fs.unlink(path.join(uploadsDir, rows[0].photo)).catch(() => {});
      }

      res.status(204).end();
    })
    .all(methodNotAllowed('GET', 'PATCH', 'DELETE'));

  return router;
}
