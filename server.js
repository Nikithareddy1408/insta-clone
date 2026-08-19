// server.js
// This is the entry point of our backend. It starts an Express web server
// that does two jobs:
//   1. Serves our frontend files (the HTML/CSS/JS in the "public" folder).
//   2. Exposes a JSON API under /api/* that the frontend's JavaScript calls
//      to sign up, log in, create posts, like posts, and comment.
// Run "npm start" (after "npm install") and visit http://localhost:3001

require('dotenv').config(); // Loads variables from a local .env file into process.env.

const express = require('express');
const cors = require('cors');
const path = require('path');

require('./db'); // Sets up the SQLite database and tables on startup.

const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const userRoutes = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/users', userRoutes);

app.listen(PORT, () => {
  console.log(`Insta-clone server running at http://localhost:${PORT}`);
});
