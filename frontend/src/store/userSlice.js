import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  token: localStorage.getItem('token') || null,
  username: localStorage.getItem('username') || null,
  type: localStorage.getItem('userType') || null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser(state, action) {
      state.token = action.payload.token;
      state.username = action.payload.username;
      state.type = action.payload.type;
      localStorage.setItem('token', action.payload.token);
      localStorage.setItem('username', action.payload.username);
      localStorage.setItem('userType', action.payload.type);
    },
    setUserType(state, action) {
      state.type = action.payload;
      localStorage.setItem('userType', action.payload);
    },
    logout(state) {
      state.token = null;
      state.username = null;
      state.type = null;
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      localStorage.removeItem('userType');
    },
  },
});

export const { setUser, setUserType, logout } = userSlice.actions;
export default userSlice.reducer;
