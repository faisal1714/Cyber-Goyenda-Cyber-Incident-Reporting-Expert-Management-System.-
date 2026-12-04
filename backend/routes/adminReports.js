const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

// Mounted at /api/admin (admin JWT is enforced by routes/admin.js)
// =========================================================
// ANALYTICS: type, severity, resolution time, workload, trend
// =========================================================
router.get('/analytics', async (req, res) => {
  try {
    const [byType] = await pool.query(
      `SELECT COALESCE(type,'Unknown') AS label, COUNT(*) AS count
       FROM user_incidents GROUP BY label ORDER BY count DESC`
    );
    const [bySeverity] = await pool.query(
      `SELECT COALESCE(severity,'Unknown') AS label, COUNT(*) AS count
       FROM user_incidents GROUP BY label ORDER BY count DESC`
    );
    const [[resolution]] = await pool.query(
      `SELECT ROUND(AVG(TIMESTAMPDIFF(MINUTE, timestamp, resolved_at)) / 60, 1) AS avg_hours,
              COUNT(*) AS resolved_count
       FROM user_incidents WHERE admin_status = 'completed' AND resolved_at IS NOT NULL`
    );
    const [resolutionByType] = await pool.query(
      `SELECT COALESCE(type,'Unknown') AS label,
              ROUND(AVG(TIMESTAMPDIFF(MINUTE, timestamp, resolved_at)) / 60, 1) AS avg_hours
       FROM user_incidents WHERE admin_status = 'completed' AND resolved_at IS NOT NULL
       GROUP BY label ORDER BY avg_hours DESC`
    );
    const [workload] = await pool.query(
      `SELECT e.name AS label,
              SUM(ui.admin_status <> 'completed') AS open_cases,
              SUM(ui.admin_status = 'completed') AS closed_cases
       FROM experts e LEFT JOIN user_incidents ui ON ui.expert_id = e.id
       GROUP BY e.id, e.name ORDER BY open_cases DESC`
    );
    const [daily] = await pool.query(
      `SELECT DATE(timestamp) AS day, COUNT(*) AS count
       FROM user_incidents WHERE timestamp >= DATE_SUB(CURDATE(), INTERVAL 13 DAY)
       GROUP BY day ORDER BY day`
    );
    res.json({
      byType,
      bySeverity,
      avgResolutionHours: resolution.avg_hours,
      resolvedCount: resolution.resolved_count,
      resolutionByType,
      workload,
      daily,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

// =========================================================
// NOTIFICATION LOG
// =========================================================
router.get('/notifications', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, user_id, incident_id, channel, delivery_status, detail, created_at
       FROM notifications ORDER BY id DESC LIMIT 100`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
});

module.exports = router;
