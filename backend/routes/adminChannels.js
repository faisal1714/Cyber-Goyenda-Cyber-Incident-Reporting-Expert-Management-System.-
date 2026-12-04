const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

// Mounted at /api/admin/channels (admin JWT enforced by routes/admin.js).
// No DELETE on purpose: deactivate with is_active = 0 so mappings are kept.
const TYPES = ['emergency', 'police', 'cert', 'regulator', 'financial', 'platform', 'legal_aid', 'other'];
const EDITABLE = ['name', 'organization', 'channel_type', 'phone', 'email', 'website_url', 'description',
  'available_hours', 'is_emergency', 'is_active', 'source_url', 'last_verified_at'];

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM reporting_channels ORDER BY id');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

router.post('/', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.code || !b.name) return res.status(400).json({ status: 'error', message: 'code and name are required' });
    if (b.channel_type && !TYPES.includes(b.channel_type)) {
      return res.status(400).json({ status: 'error', message: 'Invalid channel_type' });
    }
    const [dup] = await pool.query('SELECT id FROM reporting_channels WHERE code = ?', [b.code]);
    if (dup.length) return res.status(409).json({ status: 'error', message: 'A channel with this code already exists' });

    const [r] = await pool.query(
      `INSERT INTO reporting_channels
         (code, name, organization, channel_type, phone, email, website_url, description,
          available_hours, is_emergency, source_url, last_verified_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [b.code, b.name, b.organization || null, b.channel_type || 'other', b.phone || null, b.email || null,
       b.website_url || null, b.description || null, b.available_hours || null, b.is_emergency ? 1 : 0,
       b.source_url || null, b.last_verified_at || null]
    );
    res.status(201).json({ status: 'success', id: r.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const b = req.body || {};
    if (b.channel_type && !TYPES.includes(b.channel_type)) {
      return res.status(400).json({ status: 'error', message: 'Invalid channel_type' });
    }
    const sets = [];
    const vals = [];
    for (const col of EDITABLE) {
      if (b[col] === undefined) continue;
      sets.push(`${col} = ?`);
      vals.push(['is_emergency', 'is_active'].includes(col) ? (b[col] ? 1 : 0) : b[col] === '' ? null : b[col]);
    }
    if (!sets.length) return res.status(400).json({ status: 'error', message: 'Nothing to update' });
    const [r] = await pool.query(`UPDATE reporting_channels SET ${sets.join(', ')} WHERE id = ?`, [...vals, req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Channel not found' });
    res.json({ status: 'success' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

module.exports = router;
