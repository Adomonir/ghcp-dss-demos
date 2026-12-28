const express = require('express');

function createFavoritesRouter({ usersFile, booksFile, readJSON, writeJSON, authenticateToken }) {
  const router = express.Router();

  const getFavoriteComment = (user, bookId) => {
    if (user.favoriteComments && typeof user.favoriteComments[bookId] === 'string') {
      return user.favoriteComments[bookId];
    }
    if (user.comments && typeof user.comments[bookId] === 'string') {
      return user.comments[bookId];
    }
    const favorite = user.favorites.find(item =>
      typeof item === 'object' && item !== null && item.id === bookId
    );
    return favorite && typeof favorite.comment === 'string' ? favorite.comment : '';
  };

  const setFavoriteComment = (user, bookId, comment) => {
    if (!user.favoriteComments || typeof user.favoriteComments !== 'object') {
      user.favoriteComments = {};
    }
    user.favoriteComments[bookId] = comment;

    if (user.comments && typeof user.comments === 'object') {
      user.comments[bookId] = comment;
    }

    user.favorites = user.favorites.map(item =>
      typeof item === 'object' && item !== null && item.id === bookId
        ? { ...item, comment }
        : item
    );
  };

  router.get('/', authenticateToken, (req, res) => {
    const users = readJSON(usersFile);
    const user = users.find(u => u.username === req.user.username);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const books = readJSON(booksFile);
    if (!Array.isArray(user.favorites)) user.favorites = [];
    const favorites = books
      .filter(b => user.favorites.some(item =>
        item === b.id || (typeof item === 'object' && item !== null && item.id === b.id)
      ))
      .map(book => {
        const comment = getFavoriteComment(user, book.id);
        return comment ? { ...book, comment } : { ...book };
      });
    res.json(favorites);
  });

  router.post('/', authenticateToken, (req, res) => {
    const { bookId, comment } = req.body;
    if (!bookId) return res.status(400).json({ message: 'Book ID required' });
    const users = readJSON(usersFile);
    const user = users.find(u => u.username === req.user.username);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!Array.isArray(user.favorites)) user.favorites = [];
    const isFavorite = user.favorites.some(item =>
      item === bookId || (typeof item === 'object' && item !== null && item.id === bookId)
    );
    if (!isFavorite) {
      user.favorites.push(bookId);
    }
    if (typeof comment === 'string') {
      const trimmedComment = comment.trim();
      if (!trimmedComment) return res.status(400).json({ message: 'Comment required' });
      setFavoriteComment(user, bookId, trimmedComment);
      writeJSON(usersFile, users);
      return res.status(200).json({
        message: 'Favorite comment updated',
        bookId,
        comment: trimmedComment,
      });
    }
    writeJSON(usersFile, users);
    res.status(200).json({ message: 'Book added to favorites' });
  });

  const updateFavoriteComment = (req, res) => {
    const bookId = req.params.bookId || req.body.bookId;
    const comment = req.body.comment;
    if (!bookId) return res.status(400).json({ message: 'Book ID required' });
    if (typeof comment !== 'string' || !comment.trim()) {
      return res.status(400).json({ message: 'Comment required' });
    }

    const users = readJSON(usersFile);
    const user = users.find(u => u.username === req.user.username);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!Array.isArray(user.favorites)) user.favorites = [];
    const isFavorite = user.favorites.some(item =>
      item === bookId || (typeof item === 'object' && item !== null && item.id === bookId)
    );
    if (!isFavorite) return res.status(404).json({ message: 'Favorite not found' });

    setFavoriteComment(user, bookId, comment.trim());
    writeJSON(usersFile, users);
    res.status(200).json({ message: 'Favorite comment updated', bookId, comment: comment.trim() });
  };

  router.post('/:bookId/comment', authenticateToken, updateFavoriteComment);
  router.put('/:bookId/comment', authenticateToken, updateFavoriteComment);
  router.patch('/:bookId/comment', authenticateToken, updateFavoriteComment);

  router.delete('/:bookId', authenticateToken, (req, res) => {
    const bookId = req.params.bookId;
    const users = readJSON(usersFile);
    const user = users.find(u => u.username === req.user.username);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!Array.isArray(user.favorites)) user.favorites = [];
    user.favorites = user.favorites.filter(item =>
      item !== bookId &&
      !(typeof item === 'object' && item !== null && item.id === bookId)
    );
    if (user.favoriteComments && typeof user.favoriteComments === 'object') {
      delete user.favoriteComments[bookId];
    }
    if (user.comments && typeof user.comments === 'object') {
      delete user.comments[bookId];
    }
    writeJSON(usersFile, users);
    res.status(200).json({ message: 'Book removed from favorites' });
  });

  return router;
}

module.exports = createFavoritesRouter;
