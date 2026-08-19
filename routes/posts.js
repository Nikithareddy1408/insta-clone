// routes/posts.js
// Handles everything related to posts: creating them, listing the feed,
// liking/unliking, commenting, and fetching a single user's posts for their
// profile page. Every route here requires the user to be logged in
// (see requireAuth in middleware/auth.js).

const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Turns a raw post row into the shape the frontend wants: who posted it,
// how many likes/comments it has, and whether the current user liked it.
function attachPostStats(post, currentUserId) {
  const { count: likeCount } = db
    .prepare('SELECT COUNT(*) AS count FROM likes WHERE post_id = ?')
    .get(post.id);
  const comments = db
    .prepare(
      `SELECT comments.*, users.username AS username
       FROM comments
       JOIN users ON users.id = comments.user_id
       WHERE comments.post_id = ?
       ORDER BY comments.created_at ASC, comments.id ASC`
    )
    .all(post.id);
  const likedByMe = !!db
    .prepare('SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?')
    .get(post.id, currentUserId);

  return {
    id: post.id,
    imageUrl: post.image_url,
    caption: post.caption,
    createdAt: post.created_at,
    username: post.username,
    userId: post.user_id,
    likeCount,
    commentCount: comments.length,
    likedByMe,
    comments: comments.map((c) => ({
      id: c.id,
      text: c.text,
      username: c.username,
      createdAt: c.created_at,
    })),
  };
}

// GET /api/posts - the main feed, newest posts first.
router.get('/', requireAuth, (req, res) => {
  const posts = db
    .prepare(
      `SELECT posts.*, users.username AS username
       FROM posts
       JOIN users ON users.id = posts.user_id
       ORDER BY posts.created_at DESC, posts.id DESC`
    )
    .all();

  res.json({ posts: posts.map((p) => attachPostStats(p, req.user.id)) });
});

// POST /api/posts - create a new post (caption + image URL).
router.post('/', requireAuth, (req, res) => {
  const { imageUrl, caption } = req.body || {};

  if (!imageUrl) {
    return res.status(400).json({ error: 'imageUrl is required' });
  }

  const result = db
    .prepare('INSERT INTO posts (user_id, image_url, caption) VALUES (?, ?, ?)')
    .run(req.user.id, imageUrl, caption || '');

  const post = db
    .prepare(
      `SELECT posts.*, users.username AS username
       FROM posts JOIN users ON users.id = posts.user_id
       WHERE posts.id = ?`
    )
    .get(result.lastInsertRowid);

  res.status(201).json({ post: attachPostStats(post, req.user.id) });
});

// POST /api/posts/:id/like - toggles a like on/off for the current user.
router.post('/:id/like', requireAuth, (req, res) => {
  const postId = Number(req.params.id);
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
  if (!post) {
    return res.status(404).json({ error: 'Post not found' });
  }

  const existing = db
    .prepare('SELECT id FROM likes WHERE post_id = ? AND user_id = ?')
    .get(postId, req.user.id);

  if (existing) {
    db.prepare('DELETE FROM likes WHERE id = ?').run(existing.id);
  } else {
    db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?)').run(
      postId,
      req.user.id
    );
  }

  const { count: likeCount } = db
    .prepare('SELECT COUNT(*) AS count FROM likes WHERE post_id = ?')
    .get(postId);

  res.json({ liked: !existing, likeCount });
});

// GET /api/posts/:id/comments - list comments for a post, oldest first.
router.get('/:id/comments', requireAuth, (req, res) => {
  const postId = Number(req.params.id);
  const comments = db
    .prepare(
      `SELECT comments.*, users.username AS username
       FROM comments
       JOIN users ON users.id = comments.user_id
       WHERE comments.post_id = ?
       ORDER BY comments.created_at ASC, comments.id ASC`
    )
    .all(postId);

  res.json({
    comments: comments.map((c) => ({
      id: c.id,
      text: c.text,
      username: c.username,
      createdAt: c.created_at,
    })),
  });
});

// POST /api/posts/:id/comments - add a comment to a post.
router.post('/:id/comments', requireAuth, (req, res) => {
  const postId = Number(req.params.id);
  const { text } = req.body || {};

  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Comment text is required' });
  }

  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
  if (!post) {
    return res.status(404).json({ error: 'Post not found' });
  }

  const result = db
    .prepare('INSERT INTO comments (post_id, user_id, text) VALUES (?, ?, ?)')
    .run(postId, req.user.id, text.trim());

  res.status(201).json({
    comment: {
      id: result.lastInsertRowid,
      text: text.trim(),
      username: req.user.username,
      createdAt: new Date().toISOString(),
    },
  });
});

module.exports = router;
