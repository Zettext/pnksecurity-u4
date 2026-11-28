import fs from 'fs';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const sslConfig = process.env.DB_SSL_CA
  ? { rejectUnauthorized: true, ca: fs.readFileSync(process.env.DB_SSL_CA, 'utf8') }
  : undefined;

export const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'pnk_security',
  user: process.env.DB_USER || 'pnk_app',
  password: process.env.DB_PASSWORD || '',
  ssl: sslConfig,
});
