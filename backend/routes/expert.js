const express = require('express');
const pool = require('../db/pool');
const authExpert = require('../middleware/authExpert');
const { notifyStatusChange } = require('../services/notificationService');
const { recordStatusChange, getCurrentAdminStatus } = require('../services/statusHistory');
const requireVerifiedExpert = require('../middleware/requireVerifiedExpert');
const { isMissingSchema } = require('../services/schemaCompat');

const router = express.Router();

// All expert routes require a valid expert JWT
router.use(authExpert);
// a suspended / unverified expert keeps no access even with an old token
router.use(requireVerifiedExpert);

// ---------------------------------------------------------
// GET /api/expert/incidents  (cases assigned to this expert)
// ---------------------------------------------------------
router.get('/incidents', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT ui.id, ui.type, ui.severity, ui.description, ui.admin_status,
              ui.confidence, ui.timestamp, u.username, u.email
       FROM user_incidents ui JOIN users u ON ui.user_id = u.id
       WHERE ui.expert_id = ?
       ORDER BY (ui.admin_status = 'completed'), ui.id DESC`,
      [req.expert.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// ---------------------------------------------------------
// POST /api/expert/incidents/:id/status  { status: 'in_progress' | 'completed' }
// ---------------------------------------------------------
router.post('/incidents/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['in_progress', 'completed'].includes(status)) {
      return res.status(400).json({ status: 'error', message: 'Invalid status' });
    }

    const previous = await getCurrentAdminStatus(req.params.id);
    const [result] = await pool.query(
      `UPDATE user_incidents
       SET admin_status = ?, resolved_at = IF(? = 'completed', NOW(), NULL)
       WHERE id = ? AND expert_id = ?`,
      [status, status, req.params.id, req.expert.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Incident not assigned to you' });
    }

    await recordStatusChange({
      incidentId: req.params.id,
      from: previous,
      to: status,
      actorType: 'expert',
      actorId: req.expert.id,
      note: status === 'completed' ? 'Marked completed by expert' : 'Expert started working on the case',
    });
    if (status === 'completed') {
      try {
        await pool.query(
          `UPDATE expert_requests SET status = 'completed', updated_at = NOW()
           WHERE incident_id = ? AND status IN ('approved','assigned')`,
          [req.params.id]
        );
      } catch (err) {
        if (!isMissingSchema(err)) console.error(err);
      }
    }
    notifyStatusChange(req.params.id, status);
    res.json({ status: 'success' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

module.exports = router;
