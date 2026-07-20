// routes/comments.js
// GET  /api/posts/:postId/comments  - list comments on a post
// POST /api/posts/:postId/comments  - add a comment to a post
//
// Mounted at /api/posts/:postId/comments in server.js (mergeParams lets
// this router read :postId from the parent route).

const express = require('express');
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });

router.get('/', (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.postId);
  if (!post) return res.status(404).json({ error: 'post not found' });

  const rows = db.prepare(`
    SELECT comments.id, comments.content, comments.created_at,
           users.id AS user_id, users.username, users.avatar
    FROM comments
    JOIN users ON users.id = comments.user_id
    WHERE comments.post_id = ?
    ORDER BY comments.created_at ASC
  `).all(req.params.postId);

  const comments = rows.map(r => ({
    id: r.id,
    content: r.content,
    created_at: r.created_at,
    author: { id: r.user_id, username: r.username, avatar: r.avatar }
  }));

  res.json(comments);
});

router.post('/', requireAuth, (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'content is required' });
  }
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.postId);
  if (!post) return res.status(404).json({ error: 'post not found' });

  const info = db.prepare('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)')
    .run(req.params.postId, req.user.id, content.trim());

  res.status(201).json({
    id: info.lastInsertRowid,
    content: content.trim(),
    created_at: new Date().toISOString(),
    author: { id: req.user.id, username: req.user.username }
  });
});

module.exports = router;
