import app from './app.js';
import config from './config.js';
import logger from './logger.js';
import pool from './db.js';

const server = app.listen(config.port, () => logger.info(`API listening on http://localhost:${config.port}`));

process.on('unhandledRejection', (err) => logger.error({ err }, 'Unhandled promise rejection'));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    logger.info(`${signal} received, shutting down`);
    server.close(() => pool.end().finally(() => process.exit(0)));
  });
}
