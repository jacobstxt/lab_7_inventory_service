import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../db.js';
import { HttpError, methodNotAllowed } from '../errors.js';
import { createUpload, discardUpload } from '../upload.js';
import { toItem, loadItem } from '../items.js';

export function createPhotoRouter(uploadsDir) {
  const router = Router();
  const upload = createUpload(uploadsDir);

  router.route('/items/:id/photo')
    .get(loadItem, (req, res, next) => {
      const { item } = req;
      if (!item.photo) {
        throw new HttpError(404, `Item with id ${item.id} has no photo`);
      }

      // nosniff — браузер не вгадує тип, а довіряє Content-Type
      res.set('X-Content-Type-Options', 'nosniff');

      // sendFile сам ставить Content-Type за розширенням (image/webp тощо)
      // і НЕ ставить Content-Disposition: attachment → браузер показує, а не скачує
      res.sendFile(path.join(uploadsDir, item.photo), (err) => {
        if (!err) return;
        if (err.code === 'ENOENT') {
          next(new HttpError(404, `Photo file for item ${item.id} is missing`));
        } else {
          next(err);
        }
      });
    })
    .put(loadItem, upload.single('photo'), async (req, res) => {
      if (!req.file) {
        throw new HttpError(400, 'Field "photo" with an image file is required (multipart/form-data)');
      }

      const oldPhoto = req.item.photo;

      let rows;
      try {
        ({ rows } = await pool.query(
          'UPDATE items SET photo = $1, updated_at = now() WHERE id = $2 RETURNING *',
          [req.file.filename, req.item.id],
        ));
      } catch (err) {
        await discardUpload(req.file);
        throw err;
      }

      if (rows.length === 0) {
        // річ видалили між loadItem і UPDATE
        await discardUpload(req.file);
        throw new HttpError(404, `Item with id ${req.item.id} not found`);
      }

      // Старе фото більше нікому не потрібне
      if (oldPhoto) {
        await fs.unlink(path.join(uploadsDir, oldPhoto)).catch(() => {});
      }

      res.json(toItem(rows[0]));
    })
    .all(methodNotAllowed('GET', 'PUT'));

  return router;
}
