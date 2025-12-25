import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { getCurrentUser } from './store/slices/authSlice';

// Auth Pages
import Login from './pages/auth/Login';
import PasswordReset from './pages/auth/PasswordReset';
import PasswordResetConfirm from './pages/auth/PasswordResetConfirm';

// Main Pages
import Dashboard from './pages/Dashboard';
import PollsList from './pages/polls/PollsList';
import PollDetail from './pages/polls/PollDetail';
import CreatePoll from './pages/polls/CreatePoll';
import PostsList from './pages/posts/PostsList';
import PostDetail from './pages/posts/PostDetail';
import CreatePost from './pages/posts/CreatePost';
import DocumentsList from './pages/documents/DocumentsList';
import DocumentDetail from './pages/documents/DocumentDetail';
import Chat from './pages/Chat';
import AuditLog from './pages/AuditLog';
import UsersList from './pages/users/UsersList';
import UserProfile from './pages/users/UserProfile';
import Register from './pages/users/Register';

// Components
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import MainLayout from './components/layout/MainLayout';
import LoadingSpinner from './components/common/LoadingSpinner';

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, loading } = useSelector((state) => state.auth);

  useEffect(() => {
    // Check if user is authenticated on app load
    const token = localStorage.getItem('token');
    if (token && !isAuthenticated) {
      dispatch(getCurrentUser());
    }
  }, [dispatch, isAuthenticated]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/password-reset" element={<PasswordReset />} />
      <Route path="/password-reset/confirm/:token" element={<PasswordResetConfirm />} />
      <Route path="/password-reset/confirm" element={<PasswordResetConfirm />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          
          {/* Polls - Available for all users */}
          <Route path="/polls" element={<PollsList />} />
          <Route path="/polls/:id" element={<PollDetail />} />
          <Route path="/polls/create" element={<AdminRoute><CreatePoll /></AdminRoute>} />
          
          {/* Posts */}
          <Route path="/posts" element={<PostsList />} />
          <Route path="/posts/:id" element={<PostDetail />} />
          <Route path="/posts/create" element={<AdminRoute><CreatePost /></AdminRoute>} />
          <Route path="/posts/edit/:id" element={<AdminRoute><CreatePost /></AdminRoute>} />
          
          {/* Documents */}
          <Route path="/documents" element={<DocumentsList />} />
          <Route path="/documents/:id" element={<DocumentDetail />} />
          
          {/* Chat */}
          <Route path="/chat" element={<Chat />} />
          
          {/* Audit Log - Admin only */}
          <Route path="/audit-log" element={<AdminRoute><AuditLog /></AdminRoute>} />
          
          {/* Users */}
          <Route path="/users" element={<AdminRoute><UsersList /></AdminRoute>} />
          <Route path="/register" element={<AdminRoute><Register /></AdminRoute>} />
          <Route path="/profile" element={<UserProfile />} />
        </Route>
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

