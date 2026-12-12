import { STATUS_CODES } from 'node:http';
import multer from 'multer';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function sendError(res, status, message) {
  res.status(status).json({ status, error: STATUS_CODES[status], message });
}

export function methodNotAllowed(...methods) {
  return (req, res) => {
    res.set('Allow', methods.join(', '));
    sendError(res, 405, `Method ${req.method} is not allowed for ${req.path}`);
  };
}

export function notFound(req, res) {
  sendError(res, 404, `Path ${req.path} not found`);
}

export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return sendError(res, err.status, err.message);
  }
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Photo must not exceed 5 MB'
      : `Upload error: ${err.message}`;
    return sendError(res, 400, message);
  }
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Request body is not valid JSON');
  }
  console.error(err);
  sendError(res, 500, 'Internal server error');
}