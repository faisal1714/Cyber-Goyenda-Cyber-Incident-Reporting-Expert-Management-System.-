/**
 * Small helpers that make MySQL / MariaDB migrations safe to re-run.
 * (MySQL has no "ADD COLUMN IF NOT EXISTS", so we ask information_schema.)
 * Every helper is read-then-write and never drops or rewrites existing data.
 */

async function tableExists(conn, table) {
  const [rows] = await conn.query(
    `SELECT 1 FROM information_schema.tables
     WHERE table_schema = DATABASE() AND table_name = ? LIMIT 1`,
    [table]
  );
  return rows.length > 0;
}

async function columnExists(conn, table, column) {
  const [rows] = await conn.query(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ? LIMIT 1`,
    [table, column]
  );
  return rows.length > 0;
}

async function indexExists(conn, table, indexName) {
  const [rows] = await conn.query(
    `SELECT 1 FROM information_schema.statistics
     WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ? LIMIT 1`,
    [table, indexName]
  );
  return rows.length > 0;
}

async function constraintExists(conn, table, constraintName) {
  const [rows] = await conn.query(
    `SELECT 1 FROM information_schema.table_constraints
     WHERE table_schema = DATABASE() AND table_name = ? AND constraint_name = ? LIMIT 1`,
    [table, constraintName]
  );
  return rows.length > 0;
}

/** @returns {Promise<boolean>} true if the column was added */
async function addColumnIfMissing(conn, table, column, definition) {
  if (await columnExists(conn, table, column)) return false;
  await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
  return true;
}

/** @returns {Promise<boolean>} true if the index was added */
async function addIndexIfMissing(conn, table, indexName, columnsSql) {
  if (await indexExists(conn, table, indexName)) return false;
  await conn.query(`ALTER TABLE \`${table}\` ADD INDEX \`${indexName}\` (${columnsSql})`);
  return true;
}

/** @returns {Promise<boolean>} true if the foreign key was added */
async function addForeignKeyIfMissing(conn, table, constraintName, columnSql, refTable, refColumn, onDelete) {
  if (await constraintExists(conn, table, constraintName)) return false;
  await conn.query(
    `ALTER TABLE \`${table}\` ADD CONSTRAINT \`${constraintName}\`
       FOREIGN KEY (${columnSql}) REFERENCES \`${refTable}\`(\`${refColumn}\`) ON DELETE ${onDelete}`
  );
  return true;
}

async function countRows(conn, table) {
  const [[row]] = await conn.query(`SELECT COUNT(*) AS n FROM \`${table}\``);
  return Number(row.n);
}

module.exports = {
  tableExists,
  columnExists,
  indexExists,
  constraintExists,
  addColumnIfMissing,
  addIndexIfMissing,
  addForeignKeyIfMissing,
  countRows,
};
