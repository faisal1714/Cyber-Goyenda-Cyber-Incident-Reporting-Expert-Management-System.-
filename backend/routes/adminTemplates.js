const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

// Mounted at /api/admin/templates (admin JWT is enforced by routes/admin.js)
// =========================================================
// INCIDENT TEMPLATES (CRUD) - keeps the guidance library growing
// =========================================================
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, type, severity, keywords, description FROM incident_templates ORDER BY id'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// Optional guidance fields (migration 002). Only written when the client sends them,
// so older forms that post just the original 4 fields keep working unchanged.
const EXTRA = ['category', 'preliminary_guidance', 'evidence_checklist', 'recommended_specialization'];

router.post('/', async (req, res) => {
  try {
    const { type, severity, keywords, description } = req.body;
    if (!type || !severity || !description) {
      return res
        .status(400)
        .json({ status: 'error', message: 'type, severity and description are required' });
    }
    const cols = ['type', 'severity', 'keywords', 'description'];
    const vals = [type, severity, keywords || '', description];
    for (const c of EXTRA) {
      if (req.body[c]) { cols.push(c); vals.push(req.body[c]); }
    }
    if (req.body.requires_expert !== undefined) { cols.push('requires_expert'); vals.push(req.body.requires_expert ? 1 : 0); }
    const [result] = await pool.query(
      `INSERT INTO incident_templates (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
      vals
    );
    res.status(201).json({ status: 'success', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { type, severity, keywords, description } = req.body;
    if (!type || !severity || !description) {
      return res
        .status(400)
        .json({ status: 'error', message: 'type, severity and description are required' });
    }
    const sets = ['type = ?', 'severity = ?', 'keywords = ?', 'description = ?'];
    const vals = [type, severity, keywords || '', description];
    for (const c of EXTRA) {
      if (req.body[c] !== undefined) { sets.push(`${c} = ?`); vals.push(req.body[c] || null); }
    }
    if (req.body.requires_expert !== undefined) { sets.push('requires_expert = ?'); vals.push(req.body.requires_expert ? 1 : 0); }
    await pool.query(`UPDATE incident_templates SET ${sets.join(', ')} WHERE id = ?`, [...vals, req.params.id]);
    res.json({ status: 'success' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM incident_templates WHERE id = ?', [req.params.id]);
    res.json({ status: 'deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

module.exports = router;
