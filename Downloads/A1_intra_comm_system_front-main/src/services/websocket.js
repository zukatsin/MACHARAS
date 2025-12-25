// WebSocket Service for Real-Time Chat
class WebSocketService {
  constructor() {
    this.socket = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = 3000;
    this.listeners = {};
    this.isConnecting = false;
    this.shouldReconnect = true;
  }

  connect(token) {
    if (this.socket?.readyState === WebSocket.OPEN || this.isConnecting) {
      console.log('WebSocket already connected or connecting');
      return;
    }

    this.isConnecting = true;
    this.shouldReconnect = true;

    // Determine WebSocket URL based on current location
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname;
    const roomId = 1; // General chat room ID
    const wsUrl = `${protocol}//${host}:8000/ws/chat/${roomId}/?token=${token}`;

    console.log('🔌 Connecting to WebSocket:', wsUrl);

    try {
      this.socket = new WebSocket(wsUrl);

      this.socket.onopen = () => {
        console.log('✅ WebSocket Connected to:', wsUrl);
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        
        // WebSocket connected successfully
        this.emit('connected');
        
        console.log('🔐 WebSocket authenticated (token in URL)');
      };

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('📨 WebSocket message received:', data);
          
          // Emit event based on message type
          if (data.type) {
            this.emit(data.type, data);
          }
          
          // Always emit 'message' event
          this.emit('message', data);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      this.socket.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        this.isConnecting = false;
        this.emit('error', error);
      };

      this.socket.onclose = (event) => {
        console.log('🔌 WebSocket disconnected:', event.code, event.reason);
        this.isConnecting = false;
        this.socket = null;
        this.emit('disconnected');

        // Attempt to reconnect
        if (this.shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          console.log(`🔄 Reconnecting... Attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
          
          setTimeout(() => {
            this.connect(token);
          }, this.reconnectInterval);
        } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          console.error('❌ Max reconnection attempts reached. Giving up.');
          this.emit('max_reconnect_attempts');
        }
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      this.isConnecting = false;
    }
  }

  disconnect() {
    this.shouldReconnect = false;
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    console.log('🔌 WebSocket manually disconnected');
  }

  send(data) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(data));
      console.log('📤 Sent:', data);
    } else {
      console.warn('WebSocket is not connected. Cannot send:', data);
    }
  }

  sendMessage(message) {
    this.send({
      type: 'message',
      message: message,
    });
  }

  sendTyping(isTyping) {
    this.send({
      type: 'typing',
      is_typing: isTyping,
    });
  }

  // Event listener methods
  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  off(event, callback) {
    if (!this.listeners[event]) return;
    
    this.listeners[event] = this.listeners[event].filter(
      listener => listener !== callback
    );
  }

  emit(event, data) {
    if (!this.listeners[event]) return;
    
    this.listeners[event].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in ${event} listener:`, error);
      }
    });
  }

  isConnected() {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  getReadyState() {
    return this.socket?.readyState;
  }
}

// Create singleton instance
const websocketService = new WebSocketService();

export default websocketService;

