const express = require('express');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');

function createAuthRouter({ usersFile, readJSON, writeJSON, authenticateToken, SECRET_KEY }) {
  const router = express.Router();
  const currentUserLimiter = rateLimit({ windowMs: 60 * 1000, limit: 120 });

  router.post('/register', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: 'Username and password required' });
    const users = readJSON(usersFile);
    if (users.find(u => u.username === username)) {
      return res.status(409).json({ message: 'User already exists' });
    }
    users.push({ username, password, type: 'Member', favorites: [] });
    writeJSON(usersFile, users);
    res.status(201).json({ message: 'User registered' });
  });

  router.post('/login', (req, res) => {
    const { username, password } = req.body;
    const users = readJSON(usersFile);
    const user = users.find(u => u.username === username && u.password === password);
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    const token = jwt.sign({ username }, SECRET_KEY, { expiresIn: '1h' });
    res.json({ token, type: user.type || 'Member' });
  });

  router.get('/me', currentUserLimiter, authenticateToken, (req, res) => {
    const user = readJSON(usersFile).find(u => u.username === req.user.username);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ type: user.type || 'Member' });
  });

  return router;
}

module.exports = createAuthRouter;
