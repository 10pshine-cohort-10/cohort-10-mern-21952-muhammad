import mysql from 'mysql2/promise';
import config from './config.js';

const pool = mysql.createPool({ ...config.db, connectionLimit: 10, dateStrings: false });

export default pool;
