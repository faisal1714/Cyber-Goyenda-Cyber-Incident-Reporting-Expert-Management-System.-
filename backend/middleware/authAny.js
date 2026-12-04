const { verifyToken } = require('../utils/jwt');

// Accepts a user, expert or admin token. Sets req.actor = { type, id, ... }.
function authAny(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized access' });
  }

  try {
    const decoded = verifyToken(token);
    if (!['user', 'expert', 'admin'].includes(decoded.type)) {
      return res.status(403).json({ status: 'error', message: 'Forbidden' });
    }
    req.actor = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ status: 'error', message: 'Invalid or expired token' });
  }
}

module.exports = authAny;
