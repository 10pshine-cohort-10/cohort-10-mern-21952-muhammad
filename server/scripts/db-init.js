import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import config from '../src/config.js';

const sql = (await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'))
  .replaceAll('notes_app', config.db.database);

const { database, ...connOpts } = config.db;
const conn = await mysql.createConnection({ ...connOpts, multipleStatements: true });
await conn.query(sql);
await conn.end();
console.log(`Schema applied to database "${database}"`);
