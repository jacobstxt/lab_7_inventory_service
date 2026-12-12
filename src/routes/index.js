import { Router } from 'express';
import { createRegisterRouter } from './register.js';
import { createItemsRouter } from './items.js';
import { createPhotoRouter } from './photo.js';
import { createSearchRouter } from './search.js';

export function createApiRouter(uploadsDir) {
  const router = Router();

  router.use(createRegisterRouter(uploadsDir));
  router.use(createItemsRouter(uploadsDir));
  router.use(createPhotoRouter(uploadsDir));
  router.use(createSearchRouter());

  return router;
}
