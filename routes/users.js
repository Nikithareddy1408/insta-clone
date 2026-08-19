// routes/users.js
// Handles user-profile related lookups — right now just fetching all the
// posts made by one specific user, which powers the profile page.

const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/:username/posts', requireAuth, (req, res) => {
  const user = db
    .prepare('SELECT id, username FROM users WHERE username = ?')
    .get(req.params.username);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const posts = db
    .prepare(
      `SELECT posts.*, users.username AS username
       FROM posts
       JOIN users ON users.id = posts.user_id
       WHERE posts.user_id = ?
       ORDER BY posts.created_at DESC, posts.id DESC`
    )
    .all(user.id);

  const shaped = posts.map((post) => {
    const { count: likeCount } = db
      .prepare('SELECT COUNT(*) AS count FROM likes WHERE post_id = ?')
      .get(post.id);
    const { count: commentCount } = db
      .prepare('SELECT COUNT(*) AS count FROM comments WHERE post_id = ?')
      .get(post.id);
    const likedByMe = !!db
      .prepare('SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?')
      .get(post.id, req.user.id);

    return {
      id: post.id,
      imageUrl: post.image_url,
      caption: post.caption,
      createdAt: post.created_at,
      username: post.username,
      likeCount,
      commentCount,
      likedByMe,
    };
  });

  res.json({ user, posts: shaped });
});

module.exports = router;
