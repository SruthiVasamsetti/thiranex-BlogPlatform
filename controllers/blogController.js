const pool = require('../config/db');

const getAllPosts = async (req, res) => {
  try {
    const [posts] = await pool.query(
      `SELECT p.id, p.title, p.content, p.created_at, u.username AS author
       FROM posts p
       JOIN users u ON p.user_id = u.id
       ORDER BY p.created_at DESC`
    );
    res.json(posts);
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ message: 'Unable to load posts.' });
  }
};

const getMyPosts = async (req, res) => {
  try {
    const [posts] = await pool.query(
      `SELECT id, title, content, created_at
       FROM posts
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json(posts);
  } catch (error) {
    console.error('Get my posts error:', error);
    res.status(500).json({ message: 'Unable to load your posts.' });
  }
};

const getPostById = async (req, res) => {
  const { id } = req.params;

  try {
    const [posts] = await pool.query(
      `SELECT p.id, p.title, p.content, p.created_at, u.username AS author
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [id]
    );

    if (posts.length === 0) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const [comments] = await pool.query(
      `SELECT id, username, comment_text, created_at
       FROM comments
       WHERE post_id = ?
       ORDER BY created_at ASC`,
      [id]
    );

    res.json({ post: posts[0], comments });
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ message: 'Unable to load post.' });
  }
};

const createPost = async (req, res) => {
  const { title, content } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?)',
      [req.user.id, title.trim(), content.trim()]
    );

    res.status(201).json({ message: 'Post created.', postId: result.insertId });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ message: 'Unable to create post.' });
  }
};

const updatePost = async (req, res) => {
  const { id } = req.params;
  const { title, content } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required.' });
  }

  try {
    const [posts] = await pool.query('SELECT user_id FROM posts WHERE id = ?', [id]);
    if (posts.length === 0) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    if (posts[0].user_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only edit your own posts.' });
    }

    await pool.query('UPDATE posts SET title = ?, content = ? WHERE id = ?', [title.trim(), content.trim(), id]);
    res.json({ message: 'Post updated.' });
  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({ message: 'Unable to update post.' });
  }
};

const deletePost = async (req, res) => {
  const { id } = req.params;

  try {
    const [posts] = await pool.query('SELECT user_id FROM posts WHERE id = ?', [id]);
    if (posts.length === 0) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    if (posts[0].user_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own posts.' });
    }

    await pool.query('DELETE FROM comments WHERE post_id = ?', [id]);
    await pool.query('DELETE FROM posts WHERE id = ?', [id]);
    res.json({ message: 'Post deleted.' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ message: 'Unable to delete post.' });
  }
};

const createComment = async (req, res) => {
  const { id } = req.params;
  const { username, comment_text } = req.body;

  if (!username || !comment_text) {
    return res.status(400).json({ message: 'Username and comment text are required.' });
  }

  try {
    const [posts] = await pool.query('SELECT id FROM posts WHERE id = ?', [id]);
    if (posts.length === 0) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    await pool.query(
      'INSERT INTO comments (post_id, username, comment_text) VALUES (?, ?, ?)',
      [id, username.trim(), comment_text.trim()]
    );

    res.status(201).json({ message: 'Comment added.' });
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({ message: 'Unable to add comment.' });
  }
};

module.exports = {
  getAllPosts,
  getMyPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  createComment,
};
