const express = require('express');
const pool = require('../db/pool');
const { isMissingSchema } = require('../services/schemaCompat');

const router = express.Router();

// ---------------------------------------------------------
// GET /api/reporting-channels[?template_id=ID][&type=police]
// Public, read-only: these are public agency contact points. Only active
// channels are returned.
// ---------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const params = [];
    let sql = `SELECT rc.id, rc.code, rc.name, rc.organization, rc.channel_type, rc.phone, rc.email,
                      rc.website_url, rc.description, rc.available_hours, rc.is_emergency, rc.last_verified_at
               FROM reporting_channels rc`;
    const where = ['rc.is_active = 1'];

    if (req.query.template_id) {
      sql += ' JOIN template_reporting_channels trc ON trc.channel_id = rc.id';
      where.push('trc.template_id = ?');
      params.push(Number(req.query.template_id) || 0);
    }
    if (req.query.type) {
      where.push('rc.channel_type = ?');
      params.push(String(req.query.type));
    }
    sql += ` WHERE ${where.join(' AND ')} ORDER BY rc.is_emergency DESC, rc.id`;

    const [rows] = await pool.query(sql, params);
    res.json({ status: 'success', channels: rows });
  } catch (err) {
    if (isMissingSchema(err)) return res.json({ status: 'success', channels: [] });
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

module.exports = router;
