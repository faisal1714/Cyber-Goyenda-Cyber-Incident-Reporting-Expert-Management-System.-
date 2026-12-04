const { verifyToken } = require('../utils/jwt');

function authAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ status: 'error', message: 'Invalid Admin Login' });
  }

  try {
    const decoded = verifyToken(token);
    if (decoded.type !== 'admin') {
      return res.status(403).json({ status: 'error', message: 'Forbidden' });
    }
    req.admin = decoded; // { id, username, type }
    next();
  } catch (err) {
    return res.status(401).json({ status: 'error', message: 'Invalid or expired token' });
  }
}

module.exports = authAdmin;
