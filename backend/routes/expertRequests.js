const express = require('express');
const pool = require('../db/pool');
const { isMissingSchema } = require('../services/schemaCompat');

const router = express.Router();

// ---------------------------------------------------------
// POST /api/expert-requests
// ---------------------------------------------------------
router.post('/', async (req, res) => {
  try {
    const { full_name, email, business_name, reason, incident_id } = req.body;

    if (!full_name || !email || !business_name || !reason) {
      return res.status(400).json({ status: 'error', message: 'All fields are required' });
    }

    const { urgency, phone, preferred_contact } = req.body;
    const urgencyOk = ['low', 'normal', 'high', 'critical'].includes(urgency) ? urgency : 'normal';
    const contactOk = ['chat', 'phone', 'email', 'video'].includes(preferred_contact) ? preferred_contact : 'chat';
    try {
      await pool.query(
        `INSERT INTO expert_requests (incident_id, full_name, email, business_name, reason, urgency, phone, preferred_contact)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [incident_id || null, full_name, email, business_name, reason, urgencyOk, phone ? String(phone).slice(0, 20) : null, contactOk]
      );
    } catch (err) {
      if (!isMissingSchema(err)) throw err;
      // migration 008 not applied yet - legacy insert keeps the form working
      await pool.query(
        `INSERT INTO expert_requests (incident_id, full_name, email, business_name, reason)
         VALUES (?, ?, ?, ?, ?)`,
        [incident_id || null, full_name, email, business_name, reason]
      );
    }

    res.status(201).json({ status: 'success' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

module.exports = router;
