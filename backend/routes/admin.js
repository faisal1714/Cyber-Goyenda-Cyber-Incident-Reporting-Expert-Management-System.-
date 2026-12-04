const express = require('express');
const pool = require('../db/pool');
const bcrypt = require('bcryptjs');
const authAdmin = require('../middleware/authAdmin');
const { notifyStatusChange } = require('../services/notificationService');
const { recordStatusChange, getCurrentAdminStatus } = require('../services/statusHistory');
const { isMissingSchema } = require('../services/schemaCompat');

const router = express.Router();

// All admin routes require a valid admin JWT
router.use(authAdmin);

// Resolve an expert by display name (the dashboard still sends the name)
async function findExpertByName(name) {
  try {
    const [rows] = await pool.query('SELECT id, name, verification_status FROM experts WHERE name = ?', [name]);
    return rows[0] || null;
  } catch (err) {
    if (!isMissingSchema(err)) throw err;
    const [rows] = await pool.query('SELECT id, name FROM experts WHERE name = ?', [name]);
    return rows[0] || null;
  }
}

// Returns { result: 'ok' | 'not_found' | 'not_verified', expert }
async function assignIncident(incidentId, expertName, admin) {
  const expert = await findExpertByName(expertName);
  if (!expert) return { result: 'not_found' };
  // only vetted experts can take cases (existing experts default to 'verified')
  if (expert.verification_status && expert.verification_status !== 'verified') {
    return { result: 'not_verified', expert };
  }
  const previous = await getCurrentAdminStatus(incidentId);
  await pool.query(
    `UPDATE user_incidents SET expert_name = ?, expert_id = ?, admin_status = 'assigned' WHERE id = ?`,
    [expert.name, expert.id, incidentId]
  );
  await recordStatusChange({
    incidentId,
    from: previous,
    to: 'assigned',
    actorType: 'admin',
    actorId: admin ? admin.id : null,
    note: `Assigned to ${expert.name}`,
  });
  notifyStatusChange(incidentId, 'assigned');
  return { result: 'ok', expert };
}

function assignFailure(res, result) {
  if (result === 'not_verified') {
    return res.status(409).json({ status: 'error', message: 'Expert is not verified and cannot be assigned' });
  }
  return res.status(404).json({ status: 'error', message: 'Expert not found' });
}

// Close consultation requests tied to an incident once it is completed.
// Silently skipped if migration 008 has not been applied.
async function completeLinkedRequests(incidentId) {
  try {
    await pool.query(
      `UPDATE expert_requests SET status = 'completed', updated_at = NOW()
       WHERE incident_id = ? AND status IN ('approved','assigned')`,
      [incidentId]
    );
  } catch (err) {
    if (!isMissingSchema(err)) console.error(err);
  }
}

// ---------------------------------------------------------
// GET /api/admin/incidents
// ---------------------------------------------------------
router.get('/incidents', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        ui.id, ui.type, ui.severity, ui.status, ui.expert_name, ui.expert_id, ui.admin_status,
        ui.confidence, ui.timestamp, ui.resolved_at, u.username, u.email
      FROM user_incidents ui
      JOIN users u ON ui.user_id = u.id
      ORDER BY ui.id DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// POST /api/admin/incidents/:id/assign  { expert }
// ---------------------------------------------------------
router.post('/incidents/:id/assign', async (req, res) => {
  try {
    const { expert } = req.body;
    if (!expert) {
      return res.status(400).json({ status: 'error', message: 'Expert is required' });
    }

    const { result } = await assignIncident(req.params.id, expert, req.admin);
    if (result !== 'ok') return assignFailure(res, result);

    res.json({ status: 'success' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// POST /api/admin/incidents/:id/complete
// ---------------------------------------------------------
router.post('/incidents/:id/complete', async (req, res) => {
  try {
    const previous = await getCurrentAdminStatus(req.params.id);
    await pool.query(
      `UPDATE user_incidents SET admin_status = 'completed', resolved_at = NOW() WHERE id = ?`,
      [req.params.id]
    );
    await recordStatusChange({
      incidentId: req.params.id,
      from: previous,
      to: 'completed',
      actorType: 'admin',
      actorId: req.admin.id,
      note: 'Marked completed by admin',
    });
    await completeLinkedRequests(req.params.id);
    notifyStatusChange(req.params.id, 'completed');
    res.json({ status: 'success' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// DELETE /api/admin/incidents/:id
// ---------------------------------------------------------
router.delete('/incidents/:id', async (req, res) => {
  try {
    const id = req.params.id;
    // Delete related expert requests first (FK safety)
    await pool.query('DELETE FROM expert_requests WHERE incident_id = ?', [id]);
    await pool.query('DELETE FROM user_incidents WHERE id = ?', [id]);
    res.json({ status: 'deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// GET /api/admin/experts
// ---------------------------------------------------------
router.get('/experts', async (req, res) => {
  const base = `SELECT e.id, e.name, e.specialization, e.email, e.available,
              (e.password IS NOT NULL) AS can_login,
              (SELECT COUNT(*) FROM user_incidents ui
                 WHERE ui.expert_id = e.id AND ui.admin_status <> 'completed') AS open_cases`;
  try {
    let rows;
    try {
      [rows] = await pool.query(`${base},
              e.verification_status, e.credentials, e.organization, e.phone, e.verified_at, e.verification_notes
       FROM experts e ORDER BY e.id`);
    } catch (err) {
      if (!isMissingSchema(err)) throw err;
      [rows] = await pool.query(`${base} FROM experts e ORDER BY e.id`);
    }
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// POST /api/admin/experts/:id/verification  { status, notes }
// status: pending | verified | suspended | rejected
// ---------------------------------------------------------
router.post('/experts/:id/verification', async (req, res) => {
  try {
    const { status, notes } = req.body || {};
    if (!['pending', 'verified', 'suspended', 'rejected'].includes(status)) {
      return res.status(400).json({ status: 'error', message: 'Invalid verification status' });
    }
    const [r] = await pool.query(
      `UPDATE experts
       SET verification_status = ?, verification_notes = ?,
           verified_at = IF(? = 'verified', NOW(), verified_at),
           verified_by = IF(? = 'verified', ?, verified_by)
       WHERE id = ?`,
      [status, notes ? String(notes).slice(0, 500) : null, status, status, req.admin.id, req.params.id]
    );
    if (r.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Expert not found' });
    res.json({ status: 'success' });
  } catch (err) {
    if (isMissingSchema(err)) {
      return res.status(503).json({ status: 'error', message: 'Expert verification not set up yet (run npm run migrate)' });
    }
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// POST /api/admin/experts  { name, specialization, email }
// ---------------------------------------------------------
router.post('/experts', async (req, res) => {
  try {
    const { name, specialization, email, password, credentials, organization, phone, verification_status } = req.body;
    if (!name) {
      return res.status(400).json({ status: 'error', message: 'Name is required' });
    }
    if (password && !email) {
      return res.status(400).json({ status: 'error', message: 'Email is required to create a login' });
    }
    if (verification_status && !['pending', 'verified', 'suspended', 'rejected'].includes(verification_status)) {
      return res.status(400).json({ status: 'error', message: 'Invalid verification status' });
    }
    const hash = password ? await bcrypt.hash(password, 10) : null;

    const cols = ['name', 'specialization', 'email', 'password'];
    const vals = [name, specialization || null, email || null, hash];
    // new profile fields are only written when the form sends them (old forms keep working)
    for (const [col, v] of [['credentials', credentials], ['organization', organization], ['phone', phone], ['verification_status', verification_status]]) {
      if (v) { cols.push(col); vals.push(v); }
    }
    const [result] = await pool.query(
      `INSERT INTO experts (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
      vals
    );
    res.status(201).json({ status: 'success', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// PUT /api/admin/experts/:id  { name, specialization, email }
// ---------------------------------------------------------
router.put('/experts/:id', async (req, res) => {
  try {
    const { name, specialization, email, password, available } = req.body;
    if (!name) {
      return res.status(400).json({ status: 'error', message: 'Name is required' });
    }
    await pool.query(
      'UPDATE experts SET name = ?, specialization = ?, email = ? WHERE id = ?',
      [name, specialization || null, email || null, req.params.id]
    );
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      await pool.query('UPDATE experts SET password = ? WHERE id = ?', [hash, req.params.id]);
    }
    for (const col of ['credentials', 'organization', 'phone']) {
      if (req.body[col] !== undefined) {
        await pool.query(`UPDATE experts SET ${col} = ? WHERE id = ?`, [req.body[col] || null, req.params.id]);
      }
    }
    if (typeof available === 'boolean') {
      await pool.query('UPDATE experts SET available = ? WHERE id = ?', [available ? 1 : 0, req.params.id]);
    }
    res.json({ status: 'success' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// DELETE /api/admin/experts/:id
// Experts referenced by name (not FK) in user_incidents.expert_name,
// so deleting an expert here does not break existing assignments -
// it just removes them from the assignable list going forward.
// ---------------------------------------------------------
router.delete('/experts/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM experts WHERE id = ?', [req.params.id]);
    res.json({ status: 'deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// Updates a consultation request. Uses the new columns (note, expert link,
// updated_at) when migration 008 is applied, otherwise the legacy status-only update.
async function setRequestStatus(id, status, note, expertId) {
  try {
    await pool.query(
      `UPDATE expert_requests
       SET status = ?, admin_note = COALESCE(?, admin_note), expert_id = COALESCE(?, expert_id), updated_at = NOW()
       WHERE id = ?`,
      [status, note ? String(note).slice(0, 500) : null, expertId || null, id]
    );
  } catch (err) {
    if (!isMissingSchema(err)) throw err;
    await pool.query('UPDATE expert_requests SET status = ? WHERE id = ?', [status, id]);
  }
}

// ---------------------------------------------------------
// GET /api/admin/expert-requests
// ---------------------------------------------------------
router.get('/expert-requests', async (req, res) => {
  try {
    let rows;
    try {
      [rows] = await pool.query(`
        SELECT id, full_name, email, business_name, reason, status, incident_id, created_at,
               urgency, phone, preferred_contact, expert_id, admin_note, updated_at
        FROM expert_requests
        ORDER BY FIELD(urgency, 'critical','high','normal','low'), id DESC
      `);
    } catch (err) {
      if (!isMissingSchema(err)) throw err;
      [rows] = await pool.query(`
        SELECT id, full_name, email, business_name, reason, status, incident_id, created_at
        FROM expert_requests
        ORDER BY id DESC
      `);
    }
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// POST /api/admin/expert-requests/:id/approve
// ---------------------------------------------------------
router.post('/expert-requests/:id/approve', async (req, res) => {
  try {
    await setRequestStatus(req.params.id, 'approved', req.body && req.body.admin_note);
    res.json({ status: 'success' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// POST /api/admin/expert-requests/:id/reject
// ---------------------------------------------------------
router.post('/expert-requests/:id/reject', async (req, res) => {
  try {
    await setRequestStatus(req.params.id, 'rejected', req.body && req.body.admin_note);
    res.json({ status: 'success' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// POST /api/admin/expert-requests/:id/assign  { incident_id, expert }
// ---------------------------------------------------------
router.post('/expert-requests/:id/assign', async (req, res) => {
  try {
    const { incident_id, expert } = req.body;
    if (!incident_id || !expert) {
      return res.status(400).json({ status: 'error', message: 'incident_id and expert are required' });
    }

    const { result, expert: assigned } = await assignIncident(incident_id, expert, req.admin);
    if (result !== 'ok') return assignFailure(res, result);
    await setRequestStatus(req.params.id, 'assigned', req.body.admin_note, assigned.id);

    res.json({ status: 'success' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// DELETE /api/admin/expert-requests/:id
// ---------------------------------------------------------
router.delete('/expert-requests/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM expert_requests WHERE id = ?', [req.params.id]);
    res.json({ status: 'deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});


// Template CRUD and analytics live in their own route files
router.use('/templates', require('./adminTemplates'));
router.use('/channels', require('./adminChannels'));
router.use(require('./adminReports'));

module.exports = router;
