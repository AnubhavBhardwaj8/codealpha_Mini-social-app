// middleware/auth.js
// Verifies the "Authorization: Bearer <token>" header and attaches
// the decoded user (id, username) to req.user. Rejects the request
// with 401 if the token is missing or invalid.

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { id: payload.id, username: payload.username };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Like requireAuth, but doesn't fail the request if there's no token.
// Useful for routes that show extra info (e.g. "did I like this post")
// only when the caller is logged in.
function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      req.user = { id: payload.id, username: payload.username };
    } catch (err) {
      // ignore invalid token, treat as logged out
    }
  }
  next();
}

module.exports = { requireAuth, optionalAuth, JWT_SECRET };
