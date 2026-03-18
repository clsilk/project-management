import { Pool } from 'pg';
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * PostgreSQL connection pool.
 *
 * Configure via environment variables:
 *   PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD
 *
 * Or set DATABASE_URL for a connection string.
 */
const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432'),
  database: process.env.PGDATABASE || 'mdi',
  user: process.env.PGUSER || 'mdi',
  password: process.env.PGPASSWORD || 'mdi',
});

export { pool };

export function getPool(): Pool {
  return pool;
}

/**
 * Run all pending migrations from api/src/db/migrations/.
 * Tracks applied migrations in a _migrations table.
 */
export async function runMigrations(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    const applied = await client.query('SELECT name FROM _migrations ORDER BY name');
    const appliedSet = new Set(applied.rows.map(r => r.name));

    const migrationsDir = join(__dirname, '..', 'db', 'migrations');
    let files: string[] = [];
    try {
      files = readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
    } catch {
      // No migrations directory yet
      return;
    }

    for (const file of files) {
      if (!appliedSet.has(file)) {
        const sql = readFileSync(join(migrationsDir, file), 'utf-8');
        await client.query('BEGIN');
        try {
          await client.query(sql);
          await client.query('INSERT INTO _migrations (name) VALUES ($1)', [file]);
          await client.query('COMMIT');
          console.log(`Migration applied: ${file}`);
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        }
      }
    }
  } finally {
    client.release();
  }
}
