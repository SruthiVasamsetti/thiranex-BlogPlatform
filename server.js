const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase } = require('./models/dbInit');
const { register, login } = require('./controllers/authController');
const {
  getAllPosts,
  getMyPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  createComment,
} = require('./controllers/blogController');
const authMiddleware = require('./middleware/authMiddleware');

const app = express();
const PORT = process.env.PORT || 5003;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.post('/api/auth/register', register);
app.post('/api/auth/login', login);

app.get('/api/posts', getAllPosts);
app.get('/api/posts/:id', getPostById);
app.post('/api/posts/:id/comments', createComment);

app.get('/api/dashboard/posts', authMiddleware, getMyPosts);
app.post('/api/dashboard/posts', authMiddleware, createPost);
app.put('/api/dashboard/posts/:id', authMiddleware, updatePost);
app.delete('/api/dashboard/posts/:id', authMiddleware, deletePost);

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Database initialization failed:', error);
    process.exit(1);
  });
