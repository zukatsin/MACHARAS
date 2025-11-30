import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { chatAPI } from '../../services/api';

const initialState = {
  messages: [],
  onlineUsers: [],
  typingUsers: [], // Array of user IDs currently typing
  loading: false,
  error: null,
  hasMore: true,
  notificationSound: localStorage.getItem('chatNotificationSound') !== 'false', // Default: true
};

// Helper function to normalize message format from backend
const normalizeMessage = (message) => {
  // Backend returns: { id, user: {...}, message, timestamp, is_edited, seen_by: [...] }
  // Frontend expects: { id, sender, sender_name, sender_avatar, content, created_at, edited, seen_by }
  
  // Get display name: use first_name + last_name if they exist, otherwise username
  let displayName = 'Unknown';
  if (message.user) {
    const firstName = message.user.first_name?.trim() || '';
    const lastName = message.user.last_name?.trim() || '';
    const fullName = `${firstName} ${lastName}`.trim();
    
    // If fullName is not empty, use it; otherwise use username
    displayName = fullName || message.user.username;
  }
  
  return {
    id: message.id,
    sender: message.user?.id,
    sender_name: displayName,
    sender_avatar: message.user?.avatar,
    content: message.message,
    created_at: message.timestamp,
    edited: message.is_edited || false,
    seen_by: message.seen_by || [],  // Array of names who have seen the message
  };
};

export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async (params, { rejectWithValue }) => {
    try {
      const response = await chatAPI.getMessages(params);
      // Normalize messages from backend format to frontend format
      if (response.data.results) {
        return {
          ...response.data,
          results: response.data.results.map(normalizeMessage),
        };
      } else if (Array.isArray(response.data)) {
        return response.data.map(normalizeMessage);
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch messages');
    }
  }
);

export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async (messageData, { rejectWithValue }) => {
    try {
      const response = await chatAPI.sendMessage(messageData);
      // Normalize message from backend format to frontend format
      return normalizeMessage(response.data);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to send message');
    }
  }
);

export const updateMessage = createAsyncThunk(
  'chat/updateMessage',
  async ({ id, messageData }, { rejectWithValue }) => {
    try {
      const response = await chatAPI.updateMessage(id, messageData);
      // Normalize the updated message
      return normalizeMessage(response.data);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update message');
    }
  }
);

export const deleteMessage = createAsyncThunk(
  'chat/deleteMessage',
  async (id, { rejectWithValue }) => {
    try {
      await chatAPI.deleteMessage(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete message');
    }
  }
);

export const fetchOnlineUsers = createAsyncThunk(
  'chat/fetchOnlineUsers',
  async (_, { rejectWithValue }) => {
    try {
      const response = await chatAPI.getOnlineUsers();
      // Normalize online users format
      const users = Array.isArray(response.data) ? response.data : [];
      return users.map(user => {
        const firstName = user.first_name?.trim() || '';
        const lastName = user.last_name?.trim() || '';
        const fullName = `${firstName} ${lastName}`.trim();
        const displayName = fullName || user.username;
        
        return {
          id: user.id,
          name: displayName,
          username: user.username,
          role: user.role || 'user',
          avatar: user.avatar,
        };
      });
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch online users');
    }
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    addMessage: (state, action) => {
      // Add message from WebSocket
      state.messages.push(action.payload);
    },
    updateMessageLocal: (state, action) => {
      const index = state.messages.findIndex(m => m.id === action.payload.id);
      if (index !== -1) {
        state.messages[index] = { ...state.messages[index], ...action.payload };
      }
    },
    deleteMessageLocal: (state, action) => {
      state.messages = state.messages.filter(m => m.id !== action.payload);
    },
    setTyping: (state, action) => {
      // Handle typing indicator
      // action.payload: { userId, isTyping }
      const { userId, isTyping } = action.payload;
      if (isTyping) {
        if (!state.typingUsers.includes(userId)) {
          state.typingUsers.push(userId);
        }
      } else {
        state.typingUsers = state.typingUsers.filter(id => id !== userId);
      }
    },
    toggleNotificationSound: (state) => {
      state.notificationSound = !state.notificationSound;
      localStorage.setItem('chatNotificationSound', state.notificationSound);
    },
    markMessageAsRead: (state, action) => {
      // Mark message as read
      const messageId = action.payload;
      const message = state.messages.find(m => m.id === messageId);
      if (message) {
        message.read = true;
      }
    },
    clearMessages: (state) => {
      state.messages = [];
    },
    updateOnlineUsers: (state, action) => {
      state.onlineUsers = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMessages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.results) {
          // Reverse the order (backend sends newest first, we want oldest first)
          const newMessages = action.payload.results.reverse();
          
          // Remove duplicates: only add messages that don't exist in state
          const existingIds = new Set(state.messages.map(m => m.id));
          const uniqueNewMessages = newMessages.filter(m => !existingIds.has(m.id));
          
          state.messages = [...state.messages, ...uniqueNewMessages];
          state.hasMore = !!action.payload.next;
        } else if (Array.isArray(action.payload)) {
          // If payload is a simple array, replace entire state
          state.messages = action.payload;
        }
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        // Message will be added via WebSocket, but we can add it optimistically
        if (!state.messages.find(m => m.id === action.payload.id)) {
          state.messages.push(action.payload);
        }
      })
      .addCase(updateMessage.fulfilled, (state, action) => {
        const index = state.messages.findIndex(m => m.id === action.payload.id);
        if (index !== -1) {
          state.messages[index] = action.payload;
        }
      })
      .addCase(deleteMessage.fulfilled, (state, action) => {
        state.messages = state.messages.filter(m => m.id !== action.payload);
      })
      .addCase(fetchOnlineUsers.fulfilled, (state, action) => {
        state.onlineUsers = action.payload;
      });
  },
});

export const {
  addMessage,
  updateMessageLocal,
  deleteMessageLocal,
  setTyping,
  clearMessages,
  updateOnlineUsers,
  toggleNotificationSound,
  markMessageAsRead,
} = chatSlice.actions;

export default chatSlice.reducer;

