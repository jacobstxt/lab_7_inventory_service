import { Router } from 'express';
import { HttpError, methodNotAllowed } from '../errors.js';
import { toItem, parseId, findItem } from '../items.js';

export function createSearchRouter() {
  const router = Router();

  router.route('/search')
    .get(async (req, res) => {
      const { id: rawId, includePhoto } = req.query;

      if (rawId === undefined || rawId === '') {
        throw new HttpError(400, 'Query parameter "id" is required');
      }
      const id = parseId(rawId);

      // Невідмічений чекбокс браузер не надсилає взагалі,
      // тому важлива лише НАЯВНІСТЬ параметра, а не його значення ("on")
      const withPhoto = includePhoto !== undefined;

      const item = await findItem(id);
      res.json(toItem(item, { includePhoto: withPhoto }));
    })
    .all(methodNotAllowed('GET'));

  return router;
}
