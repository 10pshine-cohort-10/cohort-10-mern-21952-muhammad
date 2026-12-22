import pino from 'pino';
import config from './config.js';

const logger = pino({
  level: config.env === 'test' ? 'silent' : config.logLevel,
  redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]', '*.password'],
  transport: config.env === 'development' ? { target: 'pino-pretty', options: { colorize: true } } : undefined,
});

export default logger;
