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
  wsConnected: false, // WebSocket connection status
};

// Helper function to normalize message format from backend
const normalizeMessage = (message) => {
  // Backend HTTP API returns: { id, user: {...}, message, timestamp, is_edited, seen_by }
  // Backend WebSocket returns: { id, sender: {...}, content, created_at, message_type }
  // Frontend expects: { id, sender, sender_name, sender_avatar, content, created_at, edited, seen_by }
  
  // Detect format: HTTP API uses 'message' field, WebSocket uses 'content' field
  const isHttpFormat = 'message' in message && 'user' in message;
  const isWebSocketFormat = 'content' in message && 'sender' in message;
  
  let normalized;
  
  if (isHttpFormat) {
    // HTTP API format
    const user = message.user || {};
    const firstName = user.first_name?.trim() || '';
    const lastName = user.last_name?.trim() || '';
    const fullName = `${firstName} ${lastName}`.trim();
    const displayName = fullName || user.username || 'Unknown';
    
    normalized = {
      id: message.id,
      sender: user.id,
      sender_name: displayName,
      sender_avatar: user.avatar || null,
      content: message.message,
      created_at: message.timestamp,
      edited: message.is_edited || false,
      seen_by: message.seen_by || [],
    };
  } else if (isWebSocketFormat) {
    // WebSocket format
    const sender = message.sender || {};
    const senderName = sender.username || sender.first_name || 'Unknown';
    
    normalized = {
      id: message.id,
      sender: sender.id,
      sender_name: senderName,
      sender_avatar: sender.avatar || null,
      content: message.content,
      created_at: message.created_at,
      edited: message.is_edited || false,
      seen_by: message.seen_by || [],
    };
  } else {
    // Fallback: already normalized or unknown format
    normalized = message;
  }
  
  return normalized;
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
    setWsConnected: (state, action) => {
      state.wsConnected = action.payload;
    },
    addMessageFromWs: (state, action) => {
      // Add message from WebSocket (real-time) - Currently unused, reserved for future WebSocket
      const message = action.payload;
      
      console.log('[Redux] Adding message via WebSocket:', message.id);
      
      // Check if message already exists
      const existingMessage = state.messages.find(m => m.id === message.id);
      
      if (!existingMessage) {
        state.messages.push(message);
        console.log('[Redux] Message added. Total:', state.messages.length);
      } else {
        console.log('[Redux] Message already exists, skipping');
      }
    },
    updateMessageFromWs: (state, action) => {
      // Update message from WebSocket
      const updatedMessage = action.payload;
      const index = state.messages.findIndex(m => m.id === updatedMessage.id);
      if (index !== -1) {
        state.messages[index] = updatedMessage;
      }
    },
    deleteMessageFromWs: (state, action) => {
      // Delete message from WebSocket
      const messageId = action.payload;
      state.messages = state.messages.filter(m => m.id !== messageId);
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
          
          console.log('[Redux] Fetched', newMessages.length, 'messages from backend');
          
          // If state is empty, just add all messages
          if (state.messages.length === 0) {
            state.messages = newMessages;
            state.hasMore = !!action.payload.next;
            console.log('[Redux] First load:', state.messages.length, 'messages');
            return;
          }
          
          // Remove duplicates: only add messages that don't exist
          const existingIds = new Set(state.messages.map(m => m.id));
          const uniqueNewMessages = newMessages.filter(m => !existingIds.has(m.id));
          
          if (uniqueNewMessages.length > 0) {
            console.log('[Redux] Adding', uniqueNewMessages.length, 'new messages');
            state.messages = [...state.messages, ...uniqueNewMessages];
          } else {
            console.log('[Redux] No new messages to add');
          }
          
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
        console.log('[Redux] Message sent successfully:', action.payload?.id);
        // Don't add here - will be added by fetchMessages polling
      })
      .addCase(sendMessage.rejected, (state, action) => {
        console.error('[Redux] Failed to send message:', action.error);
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
  setWsConnected,
  addMessageFromWs,
  updateMessageFromWs,
  deleteMessageFromWs,
} = chatSlice.actions;

export default chatSlice.reducer;

