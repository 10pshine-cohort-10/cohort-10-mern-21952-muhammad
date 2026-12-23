import { AppError } from '../errors.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(404, `Route ${req.method} ${req.originalUrl} not found`));
}

function toHttp(err) {
  if (err instanceof AppError) return { status: err.status, message: err.message };
  if (err.code === 'ER_DUP_ENTRY') return { status: 409, message: 'Email already registered' };
  if (err.type === 'entity.parse.failed') return { status: 400, message: 'Malformed JSON body' };
  if (err.type === 'entity.too.large') return { status: 413, message: 'Request body too large' };
  return { status: 500, message: 'Something went wrong, please try again later' };
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const { status, message } = toHttp(err);
  const log = req.log;
  if (status >= 500) log?.error({ err }, 'Unhandled error');
  else log?.warn({ status, message }, 'Request failed');
  res.status(status).json({ error: { message } });
}
