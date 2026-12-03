/**
 * Applies pending migrations to the EXISTING database. Never drops data.
 *
 *   npm run migrate              apply pending migrations
 *   npm run migrate -- --status  show applied / pending, change nothing
 *   npm run migrate -- --dry-run same as --status
 *
 * BACK UP FIRST:  mysqldump -u root -p cyber_goyenda_app > backup.sql
 */
require('dotenv').config();
const mysql = require('mysql2/promise');
const migrations = require('./migrations');
const { tableExists } = require('./migrationHelpers');

const LOCK = 'cyber_goyenda_migrate';

async function ensureTracking(conn) {
  await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name VARCHAR(100) PRIMARY KEY,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
}

async function runMigrations(conn, { dryRun = false, log = console.log } = {}) {
  if (!(await tableExists(conn, 'users')) || !(await tableExists(conn, 'user_incidents'))) {
    throw new Error('Base tables not found. For a brand-new database run `npm run seed` (it builds the base schema, then migrates).');
  }
  await ensureTracking(conn);

  const [[lock]] = await conn.query('SELECT GET_LOCK(?, 10) AS got', [LOCK]);
  if (!lock.got) throw new Error('Another migration is running.');

  try {
    const [done] = await conn.query('SELECT name FROM schema_migrations');
    const applied = new Set(done.map((r) => r.name));
    const pending = migrations.filter((m) => !applied.has(m.name));

    log(`${applied.size} applied, ${pending.length} pending`);
    if (dryRun) {
      pending.forEach((m) => log(`  pending: ${m.name}`));
      return { applied: [], pending: pending.map((m) => m.name) };
    }

    const ran = [];
    for (const m of pending) {
      log(`-> ${m.name}`);
      await m.up(conn, (msg) => log(`   ${msg}`));
      // recorded only after success, so a failed migration is simply re-run next time
      await conn.query('INSERT INTO schema_migrations (name) VALUES (?)', [m.name]);
      ran.push(m.name);
    }
    await reportDuplicates(conn, log);
    return { applied: ran, pending: [] };
  } finally {
    await conn.query('SELECT RELEASE_LOCK(?)', [LOCK]);
  }
}

// Reports (never deletes) rows that look duplicated from earlier re-seeding.
async function reportDuplicates(conn, log) {
  const [t] = await conn.query(
    'SELECT type, COUNT(*) AS n, GROUP_CONCAT(id) AS ids FROM incident_templates GROUP BY type HAVING n > 1'
  );
  const [e] = await conn.query(
    'SELECT email, COUNT(*) AS n, GROUP_CONCAT(id) AS ids FROM experts WHERE email IS NOT NULL GROUP BY email HAVING n > 1'
  );
  if (t.length) {
    log('NOTE duplicate template types (left untouched - review in Admin > Templates):');
    t.forEach((r) => log(`   "${r.type}" x${r.n} (ids ${r.ids})`));
  }
  if (e.length) {
    log('NOTE duplicate expert emails (left untouched):');
    e.forEach((r) => log(`   ${r.email} x${r.n} (ids ${r.ids})`));
  }
}

async function main() {
  const dryRun = process.argv.includes('--dry-run') || process.argv.includes('--status');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3306,
    database: process.env.DB_NAME || 'cyber_goyenda_app',
  });
  try {
    await runMigrations(conn, { dryRun });
    console.log(dryRun ? 'Dry run complete - nothing changed.' : 'Migrations complete.');
  } finally {
    await conn.end();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Migration failed:', err.message);
    process.exit(1);
  });
}

module.exports = { runMigrations };
