import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import usersReducer from './slices/usersSlice';
import pollsReducer from './slices/pollsSlice';
import postsReducer from './slices/postsSlice';
import documentsReducer from './slices/documentsSlice';
import chatReducer from './slices/chatSlice';
import auditLogReducer from './slices/auditLogSlice';
import dashboardReducer from './slices/dashboardSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    users: usersReducer,
    polls: pollsReducer,
    posts: postsReducer,
    documents: documentsReducer,
    chat: chatReducer,
    auditLog: auditLogReducer,
    dashboard: dashboardReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

