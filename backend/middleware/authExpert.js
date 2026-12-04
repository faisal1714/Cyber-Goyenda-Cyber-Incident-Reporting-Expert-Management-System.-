const { verifyToken } = require('../utils/jwt');

function authExpert(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ status: 'error', message: 'Expert login required' });
  }

  try {
    const decoded = verifyToken(token);
    if (decoded.type !== 'expert') {
      return res.status(403).json({ status: 'error', message: 'Forbidden' });
    }
    req.expert = decoded; // { id, name, email, type }
    next();
  } catch (err) {
    return res.status(401).json({ status: 'error', message: 'Invalid or expired token' });
  }
}

module.exports = authExpert;
