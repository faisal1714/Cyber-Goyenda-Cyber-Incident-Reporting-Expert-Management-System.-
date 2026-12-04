const pool = require('../db/pool');

/**
 * Decides whether an authenticated actor may see / chat on an incident.
 *  - user   : only their own incident
 *  - expert : only incidents assigned to them
 *  - admin  : any incident
 */
function canAccess(actor, incident) {
  if (!actor || !incident) return false;
  if (actor.type === 'admin') return true;
  if (actor.type === 'user') return incident.user_id === actor.id;
  if (actor.type === 'expert') return incident.expert_id === actor.id;
  return false;
}

async function getIncidentRow(incidentId) {
  const [rows] = await pool.query('SELECT * FROM user_incidents WHERE id = ?', [incidentId]);
  return rows[0] || null;
}

module.exports = { canAccess, getIncidentRow };
