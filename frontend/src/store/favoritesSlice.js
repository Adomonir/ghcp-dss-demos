import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

export const fetchFavorites = createAsyncThunk('favorites/fetchFavorites', async (token) => {
  const res = await fetch('http://localhost:4000/api/favorites', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
});

export const addFavorite = createAsyncThunk('favorites/addFavorite', async ({ token, bookId }) => {
  await fetch('http://localhost:4000/api/favorites', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ bookId }),
  });
  return bookId;
});

export const updateFavoriteComment = createAsyncThunk(
  'favorites/updateFavoriteComment',
  async ({ token, bookId, comment }) => {
    const res = await fetch(`http://localhost:4000/api/favorites/${bookId}/comment`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ comment }),
    });
    if (!res.ok) {
      const body = await res.json();
      throw new Error(body.message || 'Failed to update favorite comment');
    }
    return { bookId, comment };
  }
);

export const removeFavorite = createAsyncThunk('favorites/removeFavorite', async ({ token, bookId }) => {
  const res = await fetch(`http://localhost:4000/api/favorites/${encodeURIComponent(bookId)}`, {
    method: 'DELETE',
    headers: { Authorization: ['Bearer', token].join(' ') },
  });
  if (!res.ok) throw new Error('Failed to remove book from favorites');
  return bookId;
});

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState: { items: [], status: 'idle' },
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchFavorites.pending, state => { state.status = 'loading'; })
      .addCase(fetchFavorites.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchFavorites.rejected, state => { state.status = 'failed'; })
      .addCase(removeFavorite.fulfilled, (state, action) => {
        state.items = state.items.filter(book => book.id !== action.payload);
      })
      .addCase(addFavorite.fulfilled, (state, action) => {
        // After adding, fetch the updated favorites list to ensure UI is in sync
      })
      .addCase(updateFavoriteComment.fulfilled, (state, action) => {
        const favorite = state.items.find(item => item.id === action.payload.bookId);
        if (favorite) favorite.comment = action.payload.comment;
      });
  },
});

export default favoritesSlice.reducer;
