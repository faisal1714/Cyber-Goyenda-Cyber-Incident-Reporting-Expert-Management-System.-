const pool = require('../db/pool');
const { isMissingSchema } = require('./schemaCompat');

/**
 * Append one row to incident_status_history. Never throws: a history problem
 * must not block the status change itself (same approach as notifications).
 */
async function recordStatusChange({ incidentId, from = null, to, actorType = 'system', actorId = null, note = null }) {
  try {
    await pool.query(
      `INSERT INTO incident_status_history (incident_id, from_status, to_status, changed_by_type, changed_by_id, note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [incidentId, from, to, actorType, actorId, note ? String(note).slice(0, 500) : null]
    );
  } catch (err) {
    if (!isMissingSchema(err)) console.error('recordStatusChange failed:', err.message);
  }
}

async function getCurrentAdminStatus(incidentId) {
  const [rows] = await pool.query('SELECT admin_status FROM user_incidents WHERE id = ?', [incidentId]);
  return rows[0] ? rows[0].admin_status : null;
}

module.exports = { recordStatusChange, getCurrentAdminStatus };
