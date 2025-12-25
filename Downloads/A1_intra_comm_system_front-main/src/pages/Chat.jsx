import { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMessages, sendMessage, deleteMessage, updateMessage, fetchOnlineUsers, clearMessages, setTyping, toggleNotificationSound, setWsConnected, addMessageFromWs, updateMessageFromWs, deleteMessageFromWs } from '../store/slices/chatSlice';
import { format } from 'date-fns';
import { ka, enUS } from 'date-fns/locale';
import EmojiPicker from 'emoji-picker-react';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useLanguage } from '../contexts/LanguageContext';
import websocketService from '../services/websocket';

const Chat = () => {
  const [messageText, setMessageText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    localStorage.getItem('chatNotifications') !== 'false'
  );
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const notificationAudioRef = useRef(null);
  const lastMessageCountRef = useRef(0);
  const isInitialLoadRef = useRef(true); // Track initial load to prevent sound on mount
  const editTextareaRef = useRef(null);
  const lastMessageIdRef = useRef(null); // Track last message to detect new ones
  
  const dispatch = useDispatch();
  const { messages, onlineUsers, typingUsers, loading, notificationSound, wsConnected } = useSelector((state) => state.chat);
  const { user } = useSelector((state) => state.auth);
  const { language, t } = useLanguage();

  const isAdmin = user?.role === 'admin';
  const dateLocale = language === 'ka' ? ka : enUS;

  // Safety check: ensure messages and onlineUsers are arrays
  const safeMessages = Array.isArray(messages) ? messages : [];
  const safeOnlineUsers = Array.isArray(onlineUsers) ? onlineUsers : [];
  const safeTypingUsers = Array.isArray(typingUsers) ? typingUsers : [];

  // Get typing users names (exclude current user)
  const typingUsersNames = safeOnlineUsers
    .filter(u => safeTypingUsers.includes(u.id) && u.id !== user?.id)
    .map(u => u.name);

  useEffect(() => {
    let isMounted = true;

    // Request notification permission on mount
    if (notificationsEnabled && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then((permission) => {
        if (permission === 'granted') {
          console.log('Notification permission granted');
        }
      });
    }

    // Clear messages on mount to prevent duplicates
    dispatch(clearMessages());

    // Load initial messages from HTTP API
    if (isMounted) {
      dispatch(fetchMessages({}));
      dispatch(fetchOnlineUsers());
    }

    // 🔌 Connect to WebSocket (disabled for now - using HTTP polling)
    const token = localStorage.getItem('token');
    console.log('🔑 Token for WebSocket:', token ? 'EXISTS' : 'MISSING');
    
    // Temporarily disable WebSocket until Backend database is fixed
    console.log('⚠️ WebSocket disabled - using HTTP polling for reliability');
    
    // if (token) {
    //   console.log('🔌 Attempting WebSocket connection...');
    //   websocketService.connect(token);
    // } else {
    //   console.warn('⚠️ No authentication token found for WebSocket');
    // }

    // 🎧 WebSocket Event Listeners
    const handleWsConnected = () => {
      console.log('✅ WebSocket connected successfully!');
      console.log('👤 User:', user?.username || user?.id);
      dispatch(setWsConnected(true));
      
      // Stop polling when WebSocket connects
      console.log('⏹️ Stopping polling (WebSocket active)');
    };

    const handleWsDisconnected = () => {
      console.log('❌ WebSocket disconnected');
      console.log('🔄 Falling back to HTTP polling');
      dispatch(setWsConnected(false));
    };

    const handleWsMessage = (data) => {
      console.log('📨 WebSocket message received:', data.type);
      
      // Normalize message from Backend format to Frontend format
      const normalizeMessage = (backendMsg) => {
        if (!backendMsg) return null;
        
        return {
          id: backendMsg.id,
          sender: backendMsg.sender?.id || backendMsg.sender,
          sender_name: backendMsg.sender?.username || backendMsg.sender?.first_name || 'Unknown',
          sender_avatar: backendMsg.sender?.avatar || null,
          content: backendMsg.content,
          created_at: backendMsg.created_at,
          edited: backendMsg.is_edited || false,
          seen_by: backendMsg.seen_by || [],
        };
      };
      
      switch (data.type) {
        case 'chat_message':
        case 'message_sent':
        case 'new_message':
          // New message received
          console.log('💬 Processing chat message:', data.message?.content?.substring(0, 30));
          
          if (data.message) {
            const normalized = normalizeMessage(data.message);
            if (normalized) {
              console.log('✅ Message normalized:', {
                id: normalized.id,
                sender: normalized.sender_name,
                isOwnMessage: normalized.sender === user?.id
              });
              
              // Remove ALL optimistic messages from current user
              // (Get current messages from store)
              setTimeout(() => {
                // Add real message (Redux will handle duplicates)
                dispatch(addMessageFromWs(normalized));
                console.log('✅ Message added to store');
              }, 0);
            }
          }
          break;
          
        case 'message_updated':
          // Message was edited
          if (data.message) {
            const normalized = normalizeMessage(data.message);
            if (normalized) {
              dispatch(updateMessageFromWs(normalized));
            }
          }
          break;
          
        case 'message_deleted':
          // Message was deleted
          if (data.message_id) {
            dispatch(deleteMessageFromWs(data.message_id));
          }
          break;
          
        case 'user_joined':
        case 'user_left':
          // User joined/left notifications (можно добавить в UI)
          console.log(`User ${data.user?.username} ${data.type === 'user_joined' ? 'joined' : 'left'}`);
          break;
          
        case 'typing':
          // Someone is typing
          if (data.user_id && data.user_id !== user?.id) {
            dispatch(setTyping({ userId: data.user_id, isTyping: data.is_typing }));
          }
          break;
          
        case 'online_users':
          // Update online users list
          if (data.users) {
            dispatch(updateOnlineUsers(data.users));
          }
          break;
          
        default:
          console.log('Unknown WebSocket message type:', data.type);
      }
    };

    const handleWsError = (error) => {
      console.error('WebSocket error:', error);
    };

    // Register WebSocket listeners
    websocketService.on('connected', handleWsConnected);
    websocketService.on('disconnected', handleWsDisconnected);
    websocketService.on('message', handleWsMessage);
    websocketService.on('error', handleWsError);

    // 🔄 HTTP Polling for messages (since WebSocket is disabled)
    console.log('🔄 Starting HTTP polling (1 second interval)');
    
    const messagesPollingInterval = setInterval(() => {
      if (isMounted) {
        dispatch(fetchMessages({}));
      }
    }, 1000); // Poll every 1 second
    
    // Fetch online users periodically
    const usersInterval = setInterval(() => {
      if (isMounted) {
        dispatch(fetchOnlineUsers());
      }
    }, 30000);

    // Listen to localStorage changes for typing indicator (for multi-tab support)
    const handleStorageChange = (e) => {
      if (e.key === 'chatTyping') {
        if (e.newValue) {
          try {
            const { userId, timestamp } = JSON.parse(e.newValue);
            // Only update if within last 3 seconds
            if (Date.now() - timestamp < 3000) {
              dispatch(setTyping({ userId, isTyping: true }));
            }
          } catch (err) {
            console.error('Error parsing typing state:', err);
          }
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      isMounted = false;
      
      // Unregister WebSocket listeners
      websocketService.off('connected', handleWsConnected);
      websocketService.off('disconnected', handleWsDisconnected);
      websocketService.off('message', handleWsMessage);
      websocketService.off('error', handleWsError);
      
      // Disconnect WebSocket
      websocketService.disconnect();
      
      // Clear all intervals
      if (messagesPollingInterval) {
        clearInterval(messagesPollingInterval);
      }
      if (usersInterval) {
        clearInterval(usersInterval);
      }
      
      window.removeEventListener('storage', handleStorageChange);
      
      // Clear connection status
      dispatch(setWsConnected(false));
    };
  }, [dispatch, notificationsEnabled, user?.id]);

  useEffect(() => {
    scrollToBottom();
    
    // Check for new messages
    if (safeMessages.length > 0) {
      const latestMessage = safeMessages[safeMessages.length - 1];
      
      // If this is a new message (different from last tracked)
      if (lastMessageIdRef.current !== null && latestMessage.id !== lastMessageIdRef.current) {
        const isOwnMessage = latestMessage.sender === user?.id;
        
        // Only notify for messages from other users
        if (!isOwnMessage && !isInitialLoadRef.current) {
          // Play notification sound
          if (notificationSound) {
            playNotificationSound();
          }
          
          // Show browser notification
          if (notificationsEnabled) {
            showBrowserNotification(latestMessage);
          }
        }
      }
      
      // Update last message ID
      lastMessageIdRef.current = latestMessage.id;
      
      // After first render, mark as not initial load
      if (isInitialLoadRef.current) {
        isInitialLoadRef.current = false;
      }
    }
    
    lastMessageCountRef.current = safeMessages.length;
  }, [messages, notificationSound, notificationsEnabled, user?.id, safeMessages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const playNotificationSound = () => {
    // Create audio element if doesn't exist
    if (!notificationAudioRef.current) {
      notificationAudioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSqAzPLTgjMGHWq+6+ibUBELTKXh8bllGghAotfywG8lBSd7zPPUgjAHHGO56+WcTQ8MUKjk9LpnHQU7ltvyxnYpBSl+zPLRfzEIGmW86OihUhIKTqfi77ZkHAcyptTyv3ElBit9y/LPgjAHG2S46OajTxMMT6bj87dkHQc7ltfyxnYpBSh9y/LQgDAGG2S46OajUBALTqfj8bZiHQU7ldvywXElBSl+zPLRfjAHGmS76OWiThELT6fj87dkHQc7ltfyx3IoBS+Cy/LQgDAGHGO76OWiThELT6bk87dmHAU7l9fywW4lBSh+zPLRfzAHHGS56OWiTxALT6fk87djHQc7ltfyx3IoBSt/yvLPgTAGG2W56OWhUQ0LSKZ1vvPWhX8S');
    }
    notificationAudioRef.current.play().catch(() => {});
  };

  const handleTyping = (text) => {
    setMessageText(text);
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // If text is empty (user deleted everything), stop typing indicator immediately
    if (!text.trim()) {
      if (isTyping) {
        setIsTyping(false);
        dispatch(setTyping({ userId: user?.id, isTyping: false }));
        localStorage.removeItem('chatTyping');
        
        // Send via WebSocket
        if (websocketService.isConnected()) {
          websocketService.sendTyping(false);
        }
      }
      return;
    }
    
    // Set typing indicator if not already typing
    if (!isTyping) {
      setIsTyping(true);
      dispatch(setTyping({ userId: user?.id, isTyping: true }));
      
      // Store typing state in localStorage for other tabs/windows to detect
      localStorage.setItem('chatTyping', JSON.stringify({ userId: user?.id, timestamp: Date.now() }));
      
      // Send via WebSocket
      if (websocketService.isConnected()) {
        websocketService.sendTyping(true);
      }
    }
    
    // Set timeout to stop typing indicator after 2 seconds of no activity
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      dispatch(setTyping({ userId: user?.id, isTyping: false }));
      localStorage.removeItem('chatTyping');
      
      // Send via WebSocket
      if (websocketService.isConnected()) {
        websocketService.sendTyping(false);
      }
    }, 2000);
  };

  const handleToggleNotificationSound = () => {
    dispatch(toggleNotificationSound());
  };

  const handleToggleNotifications = async () => {
    if (!notificationsEnabled) {
      // Enabling notifications - request permission
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          setNotificationsEnabled(true);
          localStorage.setItem('chatNotifications', 'true');
        } else {
          alert('Please enable notifications in your browser settings');
        }
      } else {
        alert('Your browser does not support notifications');
      }
    } else {
      // Disabling notifications
      setNotificationsEnabled(false);
      localStorage.setItem('chatNotifications', 'false');
    }
  };

  const showBrowserNotification = (message) => {
    // Check if browser supports notifications and permission is granted
    if ('Notification' in window && Notification.permission === 'granted') {
      // Don't show notification if window is focused
      if (!document.hidden) {
        return;
      }

      const notification = new Notification(`${message.sender_name}`, {
        body: message.content,
        icon: message.sender_avatar || '/logo192.png',
        badge: '/logo192.png',
        tag: 'chat-message',
        renotify: true,
        requireInteraction: false,
      });

      // Close notification after 5 seconds
      setTimeout(() => notification.close(), 5000);

      // Click handler - focus window when notification clicked
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    try {
      // Clear typing indicator
      setIsTyping(false);
      dispatch(setTyping({ userId: user?.id, isTyping: false }));
      localStorage.removeItem('chatTyping');
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      const userName = user?.first_name && user?.last_name 
        ? `${user.first_name} ${user.last_name}`.trim() 
        : user?.username || 'You';
      
      const currentMessage = messageText;
      setMessageText('');
      setShowEmojiPicker(false);
      
      // 🔌 Send via HTTP API directly (WebSocket disabled)
      console.log('📤 Sending message via HTTP API');
      try {
        // Send to backend
        const result = await dispatch(sendMessage({ 
          message: currentMessage,
          userId: user?.id,
          userName: userName,
          userAvatar: user?.avatar
        })).unwrap();
        
        console.log('✅ Message sent successfully, result:', result);
        
        // Message will be fetched by polling automatically
        // Force immediate fetch to show message faster
        dispatch(fetchMessages({}));
      } catch (httpError) {
        console.error('❌ Failed to send message:', httpError);
        alert(t('error.sendMessageFailed') || 'Failed to send message');
      }
    } catch (error) {
      alert(t('error.sendMessageFailed'));
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!confirm(t('confirm.deleteMessage'))) return;

    try {
      await dispatch(deleteMessage(messageId)).unwrap();
      // Clear messages first to prevent duplicates
      dispatch(clearMessages());
      // Then fetch fresh messages from backend
      await dispatch(fetchMessages({}));
    } catch (error) {
      alert(t('error.deleteMessageFailed'));
    }
  };

  const handleEditMessage = (message) => {
    setEditingMessageId(message.id);
    setEditingText(message.content);
    // Focus textarea after state update
    setTimeout(() => {
      editTextareaRef.current?.focus();
    }, 100);
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditingText('');
  };

  const handleSaveEdit = async (messageId) => {
    // If empty, just cancel editing silently
    if (!editingText.trim()) {
      handleCancelEdit();
      return;
    }

    try {
      await dispatch(updateMessage({ 
        id: messageId, 
        messageData: { message: editingText } 
      })).unwrap();
      setEditingMessageId(null);
      setEditingText('');
      // Clear messages first to prevent duplicates
      dispatch(clearMessages());
      // Then fetch fresh messages from backend
      await dispatch(fetchMessages({}));
    } catch (error) {
      // Silently fail, or could show a subtle toast notification instead
      console.error('Failed to update message:', error);
      handleCancelEdit();
    }
  };

  const onEmojiClick = (emojiObject) => {
    setMessageText(messageText + emojiObject.emoji);
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white rounded-lg shadow-md">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-semibold text-gray-900">{t('chat.generalChat')}</h2>
              {/* WebSocket Connection Status */}
              <span className={`flex items-center space-x-1 text-xs px-2 py-1 rounded-full ${
                wsConnected 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-red-100 text-red-700'
              }`}>
                <span className={`w-2 h-2 rounded-full ${
                  wsConnected ? 'bg-green-500' : 'bg-red-500'
                }`}></span>
                <span>{wsConnected ? 'Live' : 'Offline'}</span>
              </span>
            </div>
            <p className="text-sm text-gray-500">
              {t('chat.usersOnline').replace('{count}', safeOnlineUsers.length)}
            </p>
          </div>
          
          {/* Settings Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
              title="Settings"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            
            {showSettings && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                <div className="p-3">
                  <h3 className="text-sm font-semibold text-gray-900 mb-3">Chat Settings</h3>
                  
                  {/* Browser Notifications Toggle */}
                  <div className="flex items-center justify-between py-2 border-b">
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">🔔</span>
                      <div className="flex flex-col">
                        <span className="text-sm text-gray-700 font-medium">Browser Notifications</span>
                        <span className="text-xs text-gray-500">Desktop alerts for new messages</span>
                      </div>
                    </div>
                    <button
                      onClick={handleToggleNotifications}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        notificationsEnabled ? 'bg-primary-600' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  
                  {/* Notification Sound Toggle */}
                  <div className="flex items-center justify-between py-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">🔊</span>
                      <div className="flex flex-col">
                        <span className="text-sm text-gray-700 font-medium">Notification Sound</span>
                        <span className="text-xs text-gray-500">Play sound for new messages</span>
                      </div>
                    </div>
                    <button
                      onClick={handleToggleNotificationSound}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        notificationSound ? 'bg-primary-600' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          notificationSound ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading && safeMessages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <LoadingSpinner size="large" />
            </div>
          ) : safeMessages.length > 0 ? (
            safeMessages.map((message) => {
              const isOwnMessage = message.sender === user?.id;
              const isEditing = editingMessageId === message.id;
              
              return (
                <div
                  key={message.id}
                  className={`flex items-start space-x-2 ${
                    isOwnMessage ? 'flex-row-reverse space-x-reverse' : ''
                  }`}
                >
                  {/* Avatar */}
                  <div
                    className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white font-medium ${
                      isOwnMessage ? 'bg-primary-600' : 'bg-gray-600'
                    }`}
                  >
                    {message.sender_avatar ? (
                      <img
                        src={message.sender_avatar}
                        alt={message.sender_name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      getInitials(message.sender_name || 'User')
                    )}
                  </div>

                  {/* Message Content */}
                  <div
                    className={`flex-1 max-w-xl ${
                      isOwnMessage ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div className={`flex items-center space-x-2 mb-1 ${
                      isOwnMessage ? 'justify-end' : ''
                    }`}>
                      <span className="text-sm font-medium text-gray-900">
                        {message.sender_name}
                      </span>
                      <span className="text-xs text-gray-500">
                        {format(new Date(message.created_at), 'p', { locale: dateLocale })}
                      </span>
                    </div>
                    
                    {isEditing ? (
                      /* Edit Mode */
                      <div className="space-y-2">
                        <textarea
                          ref={editTextareaRef}
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          rows={3}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSaveEdit(message.id);
                            }
                            if (e.key === 'Escape') {
                              handleCancelEdit();
                            }
                          }}
                        />
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleSaveEdit(message.id)}
                            className="px-3 py-1 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
                          >
                            Save
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="px-3 py-1 bg-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-400"
                          >
                            Cancel
                          </button>
                          <span className="text-xs text-gray-500">
                            Press Enter to save, Esc to cancel
                          </span>
                        </div>
                      </div>
                    ) : (
                      /* View Mode */
                      <div
                        className={`relative group p-3 rounded-lg ${
                          isOwnMessage
                            ? 'bg-primary-600 text-white rounded-br-none'
                            : 'bg-gray-100 text-gray-900 rounded-bl-none'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{message.content}</p>
                        <div className="flex items-center justify-end space-x-2 mt-1">
                          {message.edited && (
                            <span className="text-[10px] opacity-60">edited</span>
                          )}
                          {/* Read Receipt - show checkmarks for own messages */}
                          {isOwnMessage && (
                            <span className="text-xs opacity-70" title={message.seen_by && message.seen_by.length > 0 ? "Seen" : "Delivered"}>
                              {message.seen_by && message.seen_by.length > 0 ? '✓✓' : '✓'}
                            </span>
                          )}
                        </div>
                        {/* Seen by indicator */}
                        {isOwnMessage && message.seen_by && message.seen_by.length > 0 && (
                          <div className={`text-xs mt-1 ${isOwnMessage ? 'text-white opacity-70' : 'text-gray-500'}`}>
                            ნახა: {message.seen_by.join(', ')}
                          </div>
                        )}
                        {(isOwnMessage || isAdmin) && (
                          <div className="absolute -top-8 right-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1">
                            {isOwnMessage && (
                              <button
                                onClick={() => handleEditMessage(message)}
                                className="p-1 rounded bg-blue-100 text-blue-600 hover:bg-blue-200"
                                title="Edit message"
                              >
                                <svg
                                  className="w-4 h-4"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                  />
                                </svg>
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteMessage(message.id)}
                              className="p-1 rounded bg-red-100 text-red-600 hover:bg-red-200"
                              title="Delete message"
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <svg
                className="w-16 h-16 mb-4 text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
              <p>{t('chat.noMessagesYet')}</p>
              <p className="text-sm">{t('chat.beFirst')}</p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="p-4 border-t border-gray-200">
          {/* Typing Indicator */}
          {typingUsersNames.length > 0 && (
            <div className="text-sm text-gray-500 mb-2 flex items-center space-x-2">
              <div className="flex space-x-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
              <span className="italic">
                {typingUsersNames.length === 1
                  ? `${typingUsersNames[0]} is typing...`
                  : `${typingUsersNames.join(', ')} are typing...`}
              </span>
            </div>
          )}
          <form onSubmit={handleSendMessage} className="flex items-end space-x-2">
            <div className="flex-1 relative">
              <textarea
                value={messageText}
                onChange={(e) => handleTyping(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
                placeholder={t('chat.writeMessage')}
                rows={2}
                className="input-field resize-none pr-12"
              />
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="absolute right-2 bottom-2 p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              >
                😊
              </button>
              {showEmojiPicker && (
                <div className="absolute bottom-full right-0 mb-2 z-10">
                  <EmojiPicker onEmojiClick={onEmojiClick} />
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={!messageText.trim()}
              className="btn-primary py-3 px-6"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                />
              </svg>
            </button>
          </form>
        </div>
      </div>

      {/* Online Users Sidebar */}
      <div className="hidden lg:block w-64 ml-4 bg-white rounded-lg shadow-md p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          <div className="flex items-center justify-between">
            <span>{t('chat.onlineUsers')}</span>
            <span className="text-xs font-normal text-gray-500">
              {safeOnlineUsers.length} online
            </span>
          </div>
        </h3>
        <div className="space-y-2">
          {safeOnlineUsers.map((onlineUser) => {
            const isUserTyping = safeTypingUsers.includes(onlineUser.id);
            return (
              <div key={onlineUser.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center text-white font-medium">
                    {onlineUser.avatar ? (
                      <img
                        src={onlineUser.avatar}
                        alt={onlineUser.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      getInitials(onlineUser.name)
                    )}
                  </div>
                  {/* Online Status Indicator */}
                  <span 
                    className="absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-green-500 ring-2 ring-white"
                    title="Online"
                  ></span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <p className="text-sm font-medium text-gray-900 truncate">{onlineUser.name}</p>
                    {isUserTyping && (
                      <span className="text-xs text-gray-400 italic">⌨️</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate capitalize">{onlineUser.role}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Chat;

