import axios from '../utils/axios';

// Auth API - ✅ Backend-თან დაკავშირებული
export const authAPI = {
  login: (credentials) => axios.post('/api/login/', credentials),
  logout: () => axios.post('/api/logout/'),
  register: (userData) => axios.post('/api/register/', userData),
  requestPasswordReset: (email) => axios.post('/api/password-reset/', { email }),
  requestPasswordResetByUsername: (username) => axios.post('/api/password-reset/by-username/', { username }),
  resetPassword: ({ email, token, password, confirmPassword }) => axios.post('/api/password-reset/confirm/', { 
    email, 
    token, 
    new_password: password,
    confirm_password: confirmPassword
  }),
  getCurrentUser: () => axios.get('/api/user/'),
};

// Users API
export const usersAPI = {
  getAll: (params) => Promise.resolve({ 
    data: {
      results: [],
      count: 0
    }
  }),
  getById: (id) => Promise.resolve({ data: { id, username: 'user', email: 'user@example.com' } }),
  create: (userData) => Promise.resolve({ data: { id: Date.now(), ...userData } }),
  update: (id, userData) => Promise.resolve({ data: { id, ...userData } }),
  delete: (id) => Promise.resolve({ data: { message: 'User deleted' } }),
  // ✅ Profile Update - connected to backend
  updateProfile: (userData) => axios.patch('/api/user/', userData),
  changePassword: (passwords) => Promise.resolve({ data: { message: 'Password changed successfully' } }),
  uploadAvatar: (formData) => axios.post('/api/user/avatar/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
};

// Polls API - ✅ Backend-თან დაკავშირებული
export const pollsAPI = {
  getAll: (params) => axios.get('/api/polls/', { params }),
  getById: (id) => axios.get(`/api/polls/${id}/`),
  create: (pollData) => axios.post('/api/polls/create/', pollData),
  delete: (id) => axios.delete(`/api/polls/${id}/delete/`),
  vote: (id, voteData) => axios.post(`/api/polls/${id}/vote/`, voteData),
  // ⚠️ Backend-ში არ არსებობს ჯერ
  update: (id, pollData) => Promise.resolve({ data: { id, ...pollData } }),
  getResults: (id) => axios.get(`/api/polls/${id}/`), // Same as getById, returns full poll with results
  getVoters: (id) => Promise.resolve({ data: { voters: [] } }), // Not implemented yet
  generateShareLink: (id) => Promise.resolve({ data: { share_link: `${window.location.origin}/polls/${id}` } }),
};

// Posts/News API - ✅ Backend-თან დაკავშირებული (Backend-ში "News" არის)
export const postsAPI = {
  getAll: (params) => axios.get('/api/news/', { params }),
  getById: (id) => axios.get(`/api/news/${id}/`),
  create: (postData) => axios.post('/api/news/create/', postData),
  update: (id, postData) => axios.patch(`/api/news/${id}/`, postData), // ⚠️ Backend-ში არ არსებობს ჯერ
  delete: (id) => axios.delete(`/api/news/${id}/delete/`), // ✅ Backend-თან დაკავშირებული
  uploadImage: (formData) => axios.post('/api/news/upload-image/', formData, { // ⚠️ Backend-ში არ არსებობს ჯერ
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  // ✅ Reactions and Comments Backend-connected
  addReaction: (id, reactionType) => axios.post(`/api/news/${id}/reactions/`, { reaction_type: reactionType }),
  getComments: (id) => axios.get(`/api/news/${id}/comments/`),
  addComment: (id, commentData) => axios.post(`/api/news/${id}/comments/`, commentData),
  deleteComment: (postId, commentId) => axios.delete(`/api/news/${postId}/comments/${commentId}/`),
};

// Documents API - ✅ Backend-თან დაკავშირებული
export const documentsAPI = {
  getAll: (params) => axios.get('/api/documents/', { params }),
  getById: (id) => axios.get(`/api/documents/${id}/`),
  upload: (formData) => axios.post('/api/documents/upload/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  delete: (id) => axios.delete(`/api/documents/${id}/delete/`),
  download: (id) => axios.get(`/api/documents/${id}/download/`, {
    responseType: 'blob', // Important: tells axios to expect binary data
  }),
  // ⚠️ Backend-ში არ არსებობს ჯერ
  update: (id, documentData) => Promise.resolve({ data: { id, ...documentData } }),
  getVersions: (id) => Promise.resolve({ data: { versions: [] } }),
  approve: (id) => Promise.resolve({ data: { message: 'Document approved' } }),
  reject: (id) => Promise.resolve({ data: { message: 'Document rejected' } }),
};

// Chat API - ✅ Backend-თან დაკავშირებული
export const chatAPI = {
  getMessages: (params) => axios.get('/api/chat/messages/', { params }),
  sendMessage: (messageData) => axios.post('/api/chat/messages/', messageData),
  updateMessage: (id, messageData) => axios.patch(`/api/chat/messages/${id}/`, messageData),
  deleteMessage: (id) => axios.delete(`/api/chat/messages/${id}/delete/`),
  uploadFile: (formData) => axios.post('/api/chat/upload-file/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getOnlineUsers: () => axios.get('/api/chat/online-users/'),
};

// Audit Log API - ✅ Backend-თან დაკავშირებული
export const auditLogAPI = {
  getAll: (params) => axios.get('/api/activity-log/', { params }),
  export: (params) => axios.get('/api/activity-log/export/', { params, responseType: 'blob' }), // ⚠️ Export Backend-ში არ არსებობს ჯერ
};

// Dashboard API - ✅ Backend-თან დაკავშირებული (Backend-ში overview არის)
export const dashboardAPI = {
  // Backend-ში overview ერთი endpoint-ით აბრუნებს ყველაფერს
  getOverview: () => axios.get('/api/overview/'),
  // დატოვე ძველი API-ებიც compatibility-სთვის
  getStats: () => axios.get('/api/overview/').then(res => res.data),
  getRecentDocuments: () => axios.get('/api/overview/').then(res => ({ data: res.data.recent_documents })),
  getActivePolls: () => axios.get('/api/overview/').then(res => ({ data: res.data.active_polls })),
  getRecentActivity: () => axios.get('/api/overview/').then(res => ({ data: res.data.recent_activities })),
  getLatestNews: () => axios.get('/api/overview/').then(res => ({ data: res.data.latest_news })),
};

