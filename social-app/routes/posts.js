// routes/posts.js
// GET    /api/posts             - global feed (newest first)
// GET    /api/posts/:id         - single post
// POST   /api/posts             - create a post
// DELETE /api/posts/:id         - delete your own post
// POST   /api/posts/:id/like    - like a post
// DELETE /api/posts/:id/like    - unlike a post

const express = require('express');
const db = require('../db/database');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

function attachPostMeta(post, viewerId) {
  const likeCount = db.prepare('SELECT COUNT(*) AS n FROM likes WHERE post_id = ?').get(post.id).n;
  const commentCount = db.prepare('SELECT COUNT(*) AS n FROM comments WHERE post_id = ?').get(post.id).n;
  let likedByMe = false;
  if (viewerId) {
    likedByMe = !!db.prepare('SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?').get(post.id, viewerId);
  }
  return { ...post, likeCount, commentCount, likedByMe };
}

router.get('/', optionalAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT posts.id, posts.content, posts.created_at,
           users.id AS user_id, users.username, users.avatar
    FROM posts
    JOIN users ON users.id = posts.user_id
    ORDER BY posts.created_at DESC
    LIMIT 100
  `).all();

  const posts = rows.map(row => attachPostMeta({
    id: row.id,
    content: row.content,
    created_at: row.created_at,
    author: { id: row.user_id, username: row.username, avatar: row.avatar }
  }, req.user && req.user.id));

  res.json(posts);
});

router.get('/:id', optionalAuth, (req, res) => {
  const row = db.prepare(`
    SELECT posts.id, posts.content, posts.created_at,
           users.id AS user_id, users.username, users.avatar
    FROM posts JOIN users ON users.id = posts.user_id
    WHERE posts.id = ?
  `).get(req.params.id);

  if (!row) return res.status(404).json({ error: 'post not found' });

  const post = attachPostMeta({
    id: row.id,
    content: row.content,
    created_at: row.created_at,
    author: { id: row.user_id, username: row.username, avatar: row.avatar }
  }, req.user && req.user.id);

  res.json(post);
});

router.post('/', requireAuth, (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'content is required' });
  }
  const info = db.prepare('INSERT INTO posts (user_id, content) VALUES (?, ?)')
    .run(req.user.id, content.trim());

  res.status(201).json({
    id: info.lastInsertRowid,
    content: content.trim(),
    created_at: new Date().toISOString(),
    author: { id: req.user.id, username: req.user.username },
    likeCount: 0,
    commentCount: 0,
    likedByMe: false
  });
});

router.delete('/:id', requireAuth, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'post not found' });
  if (post.user_id !== req.user.id) {
    return res.status(403).json({ error: 'you can only delete your own posts' });
  }
  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

router.post('/:id/like', requireAuth, (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'post not found' });

  try {
    db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?)')
      .run(req.params.id, req.user.id);
  } catch (err) {
    // already liked, ignore
  }
  const likeCount = db.prepare('SELECT COUNT(*) AS n FROM likes WHERE post_id = ?').get(req.params.id).n;
  res.json({ likeCount, likedByMe: true });
});

router.delete('/:id/like', requireAuth, (req, res) => {
  db.prepare('DELETE FROM likes WHERE post_id = ? AND user_id = ?').run(req.params.id, req.user.id);
  const likeCount = db.prepare('SELECT COUNT(*) AS n FROM likes WHERE post_id = ?').get(req.params.id).n;
  res.json({ likeCount, likedByMe: false });
});

module.exports = router;
