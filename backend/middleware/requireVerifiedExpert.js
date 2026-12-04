const pool = require('../db/pool');
const { isMissingSchema } = require('../services/schemaCompat');

// Runs after authExpert. Blocks experts that an admin suspended or never verified.
// If migration 007 is not applied yet, everyone stays allowed (old behaviour).
async function requireVerifiedExpert(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT verification_status FROM experts WHERE id = ?', [req.expert.id]);
    if (!rows[0]) return res.status(401).json({ status: 'error', message: 'Expert account no longer exists' });
    if (rows[0].verification_status !== 'verified') {
      return res.status(403).json({ status: 'error', message: 'Expert account is not verified' });
    }
    next();
  } catch (err) {
    if (isMissingSchema(err)) return next();
    console.error(err);
    res.status(500).json({ status: 'error' });
  }
}

module.exports = requireVerifiedExpert;
