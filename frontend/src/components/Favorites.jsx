import React, { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchFavorites, updateFavoriteComment } from '../store/favoritesSlice';
import { useNavigate } from 'react-router-dom';

const Favorites = () => {
  const dispatch = useAppDispatch();
  const favorites = useAppSelector(state => state.favorites.items);
  const status = useAppSelector(state => state.favorites.status);
  const token = useAppSelector(state => state.user.token);
  const navigate = useNavigate();
  const [comments, setComments] = useState({});
  const [savingCommentId, setSavingCommentId] = useState(null);

  useEffect(() => {
    if (!token) {
      navigate('/');
      return;
    }
    dispatch(fetchFavorites(token));
  }, [dispatch, token, navigate]);

  useEffect(() => {
    setComments(Object.fromEntries(
      favorites.map(book => [book.id, book.comment || ''])
    ));
  }, [favorites]);

  const handleSaveComment = async (bookId) => {
    setSavingCommentId(bookId);
    await dispatch(updateFavoriteComment({
      token,
      bookId,
      comment: comments[bookId] || '',
    }));
    dispatch(fetchFavorites(token));
    setSavingCommentId(null);
  };

  if (status === 'loading') return <div>Loading...</div>;
  if (status === 'failed') return <div>Failed to load favorites.</div>;

  return (
    <div>
      <h2>My Favorite Books</h2>
      {favorites.length === 0 ? (
        <div style={{
          background: '#fff',
          padding: '2rem',
          borderRadius: '8px',
          maxWidth: '400px',
          margin: '2rem auto',
          boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
          textAlign: 'center',
          color: '#888',
        }}>
          <p>No favorite books yet.</p>
          <p>
            Go to the <a href="/books" onClick={e => { e.preventDefault(); navigate('/books'); }}>book list</a> to add some!
          </p>
        </div>
      ) : (
        <ul>
          {favorites.map(book => (
            <li key={book.id}>
              <strong>{book.title}</strong> by {book.author}
              <label htmlFor={`favorite-comment-${book.id}`}>
                Comment
              </label>
              <textarea
                id={`favorite-comment-${book.id}`}
                name={`favorite-comment-${book.id}`}
                value={comments[book.id] || ''}
                onChange={event => setComments(current => ({
                  ...current,
                  [book.id]: event.target.value,
                }))}
                placeholder="Add a comment about this favorite"
                rows={3}
              />
              <button
                type="button"
                onClick={() => handleSaveComment(book.id)}
                disabled={savingCommentId === book.id}
              >
                {savingCommentId === book.id ? 'Saving...' : 'Save Comment'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Favorites;
