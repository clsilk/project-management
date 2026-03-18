import { Pool } from 'pg';
import EmbeddedPostgres from 'embedded-postgres';
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const isDevMode = process.env.MODE === 'dev';

/** Embedded Postgres instance — only used in dev mode */
let embeddedPg: EmbeddedPostgres | null = null;

/** Dev mode embedded Postgres config */
const DEV_DB_PORT = 5433;
const DEV_DB_NAME = 'mdi_dev';
const DEV_DB_USER = 'postgres';
const DEV_DB_PASSWORD = 'postgres';
const DEV_DB_DIR = join(__dirname, '..', '..', 'data', 'pgdata');

/**
 * PostgreSQL connection pool.
 *
 * MODE=dev:  Connects to an embedded PostgreSQL instance (auto-started, zero setup)
 * MODE=prod: Connects to the shared company PostgreSQL via environment variables:
 *            PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD
 */
const pool = new Pool(
  isDevMode
    ? {
        host: 'localhost',
        port: DEV_DB_PORT,
        database: DEV_DB_NAME,
        user: DEV_DB_USER,
        password: DEV_DB_PASSWORD,
      }
    : {
        host: process.env.PGHOST || 'localhost',
        port: parseInt(process.env.PGPORT || '5432'),
        database: process.env.PGDATABASE || 'mdi',
        user: process.env.PGUSER || 'mdi',
        password: process.env.PGPASSWORD || 'mdi',
      }
);

export function getPool(): Pool {
  return pool;
}

/**
 * Start the embedded PostgreSQL instance for dev mode.
 * Data is persisted to api/data/pgdata/ so it survives restarts.
 * On first run, downloads and initializes PostgreSQL automatically.
 */
export async function startDevDatabase(): Promise<void> {
  if (!isDevMode) return;

  console.log('Starting embedded PostgreSQL for dev mode...');
  embeddedPg = new EmbeddedPostgres({
    databaseDir: DEV_DB_DIR,
    user: DEV_DB_USER,
    password: DEV_DB_PASSWORD,
    port: DEV_DB_PORT,
    persistent: true,
  });

  await embeddedPg.initialise();
  await embeddedPg.start();

  // Create the app database if it doesn't exist
  try {
    await embeddedPg.createDatabase(DEV_DB_NAME);
    console.log(`Created database: ${DEV_DB_NAME}`);
  } catch {
    // Database already exists — that's fine
  }

  console.log(`Embedded PostgreSQL running on port ${DEV_DB_PORT}`);
}

/**
 * Stop the embedded PostgreSQL instance.
 * Called on process exit to clean up.
 */
export async function stopDevDatabase(): Promise<void> {
  if (embeddedPg) {
    console.log('Stopping embedded PostgreSQL...');
    await embeddedPg.stop();
    embeddedPg = null;
  }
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
