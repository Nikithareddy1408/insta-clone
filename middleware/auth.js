// middleware/auth.js
// This is Express "middleware" — a function that runs before a route handler.
// It checks that the request has a valid login token (JWT) in its
// "Authorization: Bearer <token>" header, and if so, attaches the logged-in
// user's info to req.user so the route handler knows who is making the request.

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'insta-clone-learning-secret';

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Not logged in' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { id: payload.id, username: payload.username };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

module.exports = { requireAuth, JWT_SECRET };
