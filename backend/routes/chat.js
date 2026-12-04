const express = require('express');
const pool = require('../db/pool');
const authAny = require('../middleware/authAny');
const { canAccess, getIncidentRow } = require('../services/incidentAccess');

const router = express.Router();

// ---------------------------------------------------------
// GET /api/chat/:incidentId/messages   (chat history)
// ---------------------------------------------------------
router.get('/:incidentId/messages', authAny, async (req, res) => {
  try {
    const incident = await getIncidentRow(req.params.incidentId);
    if (!canAccess(req.actor, incident)) {
      return res.status(404).json({ status: 'error', message: 'Incident not found' });
    }
    const [rows] = await pool.query(
      `SELECT id, incident_id, sender_type, sender_id, sender_name, message, sent_at
       FROM chat_messages WHERE incident_id = ? ORDER BY id ASC LIMIT 500`,
      [incident.id]
    );
    res.json({ status: 'success', messages: rows, chatEnabled: !!incident.expert_id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

module.exports = router;
