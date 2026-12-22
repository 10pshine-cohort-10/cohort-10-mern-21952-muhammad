export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const badRequest = (msg) => new AppError(400, msg);
export const unauthorized = (msg = 'Not authenticated') => new AppError(401, msg);
export const notFound = (msg = 'Not found') => new AppError(404, msg);
