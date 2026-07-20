// routes/users.js
// GET    /api/users/:id            - view a profile (with follower/following counts)
// PUT    /api/users/me             - update your own bio/avatar
// POST   /api/users/:id/follow     - follow a user
// DELETE /api/users/:id/follow     - unfollow a user
// GET    /api/users/:id/followers  - list followers
// GET    /api/users/:id/following  - list who this user follows

const express = require('express');
const db = require('../db/database');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

function getProfile(id, viewerId) {
  const user = db.prepare(
    'SELECT id, username, bio, avatar, created_at FROM users WHERE id = ?'
  ).get(id);
  if (!user) return null;

  const followers = db.prepare(
    'SELECT COUNT(*) AS n FROM follows WHERE following_id = ?'
  ).get(id).n;
  const following = db.prepare(
    'SELECT COUNT(*) AS n FROM follows WHERE follower_id = ?'
  ).get(id).n;
  const postCount = db.prepare(
    'SELECT COUNT(*) AS n FROM posts WHERE user_id = ?'
  ).get(id).n;

  let isFollowing = false;
  if (viewerId) {
    isFollowing = !!db.prepare(
      'SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?'
    ).get(viewerId, id);
  }

  return { ...user, followers, following, postCount, isFollowing };
}

router.get('/:id', optionalAuth, (req, res) => {
  const profile = getProfile(req.params.id, req.user && req.user.id);
  if (!profile) return res.status(404).json({ error: 'user not found' });
  res.json(profile);
});

router.put('/me', requireAuth, (req, res) => {
  const { bio, avatar } = req.body;
  db.prepare('UPDATE users SET bio = COALESCE(?, bio), avatar = COALESCE(?, avatar) WHERE id = ?')
    .run(bio, avatar, req.user.id);
  res.json(getProfile(req.user.id, req.user.id));
});

router.post('/:id/follow', requireAuth, (req, res) => {
  const targetId = Number(req.params.id);
  if (targetId === req.user.id) {
    return res.status(400).json({ error: "you can't follow yourself" });
  }
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(targetId);
  if (!target) return res.status(404).json({ error: 'user not found' });

  try {
    db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)')
      .run(req.user.id, targetId);
  } catch (err) {
    // UNIQUE constraint -> already following, ignore silently
  }
  res.json(getProfile(targetId, req.user.id));
});

router.delete('/:id/follow', requireAuth, (req, res) => {
  const targetId = Number(req.params.id);
  db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?')
    .run(req.user.id, targetId);
  res.json(getProfile(targetId, req.user.id));
});

router.get('/:id/followers', (req, res) => {
  const rows = db.prepare(`
    SELECT u.id, u.username, u.avatar FROM follows f
    JOIN users u ON u.id = f.follower_id
    WHERE f.following_id = ?
    ORDER BY f.created_at DESC
  `).all(req.params.id);
  res.json(rows);
});

router.get('/:id/following', (req, res) => {
  const rows = db.prepare(`
    SELECT u.id, u.username, u.avatar FROM follows f
    JOIN users u ON u.id = f.following_id
    WHERE f.follower_id = ?
    ORDER BY f.created_at DESC
  `).all(req.params.id);
  res.json(rows);
});

module.exports = router;
