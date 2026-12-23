const env = process.env;

const config = {
  port: Number(env.PORT) || 4000,
  env: env.NODE_ENV || 'development',
  logLevel: env.LOG_LEVEL || 'info',
  jwtSecret: env.JWT_SECRET || 'dev-only-secret',
  jwtExpiresIn: '7d',
  db: {
    host: env.DB_HOST || '127.0.0.1',
    port: Number(env.DB_PORT) || 3306,
    user: env.DB_USER || 'root',
    password: env.DB_PASSWORD || '',
    database: env.DB_NAME || 'notes_app',
  },
};

if (config.env === 'production' && !env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

export default config;
