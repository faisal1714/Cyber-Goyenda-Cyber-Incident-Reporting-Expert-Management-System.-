const express = require('express');
const pool = require('../db/pool');
const authUser = require('../middleware/authUser');
const authAny = require('../middleware/authAny');
const { canAccess, getIncidentRow } = require('../services/incidentAccess');
const { isMissingSchema } = require('../services/schemaCompat');
const { validateEvidence, MAX_ITEMS_PER_INCIDENT } = require('../utils/evidenceValidate');

const router = express.Router();

// ---------------------------------------------------------
// GET /api/incidents/:incidentId/history   status timeline
// (owner user, assigned expert, or any admin)
// ---------------------------------------------------------
router.get('/:incidentId/history', authAny, async (req, res) => {
  try {
    const incident = await getIncidentRow(req.params.incidentId);
    if (!canAccess(req.actor, incident)) {
      return res.status(404).json({ status: 'error', message: 'Incident not found' });
    }
    const [rows] = await pool.query(
      `SELECT id, from_status, to_status, changed_by_type, note, created_at
       FROM incident_status_history WHERE incident_id = ? ORDER BY id ASC`,
      [incident.id]
    );
    res.json({ status: 'success', history: rows });
  } catch (err) {
    if (isMissingSchema(err)) return res.json({ status: 'success', history: [] });
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Database error' });
  }
});

// ---------------------------------------------------------
// GET /api/incidents/:incidentId/evidence   evidence metadata list
// ---------------------------------------------------------
router.get('/:incidentId/evidence', authAny, async (req, res) => {
  try {
    const incident = await getIncidentRow(req.params.incidentId);
    if (!canAccess(req.actor, incident)) {
      return res.status(404).json({ status: 'error', message: 'Incident not found' });
    }
    const [rows] = await pool.query(
      `SELECT id, evidence_type, original_filename, mime_type, size_bytes, sha256,
              external_reference, description, captured_at, storage_status, created_at
       FROM incident_evidence WHERE incident_id = ? ORDER BY id ASC`,
      [incident.id]
    );
    res.json({ status: 'success', evidence: rows });
  } catch (err) {
    if (isMissingSchema(err)) return res.json({ status: 'success', evidence: [] });
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Database error' });
  }
});

// ---------------------------------------------------------
// POST /api/incidents/:incidentId/evidence   register evidence metadata
// Only the reporting user. Entries are append-only (no edit / delete route)
// so the SHA-256 fingerprints keep their value as a record.
// ---------------------------------------------------------
router.post('/:incidentId/evidence', authUser, async (req, res) => {
  try {
    const incident = await getIncidentRow(req.params.incidentId);
    if (!incident || incident.user_id !== req.user.id) {
      return res.status(404).json({ status: 'error', message: 'Incident not found' });
    }

    const check = validateEvidence(req.body);
    if (!check.ok) return res.status(400).json({ status: 'error', message: check.error });

    const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM incident_evidence WHERE incident_id = ?', [incident.id]);
    if (n >= MAX_ITEMS_PER_INCIDENT) {
      return res.status(400).json({ status: 'error', message: `Evidence limit of ${MAX_ITEMS_PER_INCIDENT} items reached` });
    }

    const v = check.value;
    const [result] = await pool.query(
      `INSERT INTO incident_evidence
         (incident_id, submitted_by_user_id, evidence_type, original_filename, mime_type,
          size_bytes, sha256, external_reference, description, captured_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [incident.id, req.user.id, v.evidence_type, v.original_filename, v.mime_type,
       v.size_bytes, v.sha256, v.external_reference, v.description, v.captured_at]
    );
    res.status(201).json({ status: 'success', id: result.insertId });
  } catch (err) {
    if (isMissingSchema(err)) {
      return res.status(503).json({ status: 'error', message: 'Evidence storage not set up yet (run npm run migrate)' });
    }
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Database error' });
  }
});

module.exports = router;
