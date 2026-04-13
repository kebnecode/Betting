// Chat Module
class ChatManager {
    constructor() {
        this.currentRoom = null;
        this.rooms = [];
        this.messages = [];
        this.websocket = null;
        this.isConnected = false;
    }

    // Initialize chat system
    async init() {
        if (!wallet.isConnected) {
            console.log('Chat requires wallet connection');
            return;
        }

        await this.loadRooms();
        this.setupEventListeners();
        this.connectWebSocket();
    }

    // Load chat rooms
    async loadRooms() {
        try {
            const response = await safeAPICall(api.get.bind(api, '/api/chat/rooms'));
            if (response.success) {
                this.rooms = response.data;
                this.renderRooms();
            }
        } catch (error) {
            console.error('Error loading chat rooms:', error);
        }
    }

    // Render chat rooms
    renderRooms() {
        const roomsList = document.getElementById('chatRoomsList');
        if (!roomsList) return;

        roomsList.innerHTML = this.rooms.map(room => `
            <div class="chat-room-item ${this.currentRoom === room.id ? 'active' : ''}" 
                 data-room-id="${room.id}">
                <div class="room-info">
                    <h4>${room.name}</h4>
                    <span class="room-type">${room.type}</span>
                </div>
                <div class="room-stats">
                    <span class="member-count">
                        <i class="fas fa-users"></i> ${room.member_count || 0}
                    </span>
                    ${room.unread_count > 0 ? `
                        <span class="unread-badge">${room.unread_count}</span>
                    ` : ''}
                </div>
            </div>
        `).join('');

        // Add click handlers
        roomsList.querySelectorAll('.chat-room-item').forEach(item => {
            item.addEventListener('click', () => {
                const roomId = parseInt(item.dataset.roomId);
                this.joinRoom(roomId);
            });
        });
    }

    // Join a chat room
    async joinRoom(roomId) {
        try {
            const response = await safeAPICall(api.post.bind(api, `/api/chat/rooms/${roomId}/join`));
            if (response.success) {
                this.currentRoom = roomId;
                await this.loadMessages(roomId);
                this.renderRooms();
                this.showChatInterface();
            }
        } catch (error) {
            console.error('Error joining room:', error);
        }
    }

    // Load messages for a room
    async loadMessages(roomId) {
        try {
            const response = await safeAPICall(api.get.bind(api, `/api/chat/rooms/${roomId}/messages`));
            if (response.success) {
                this.messages = response.data;
                this.renderMessages();
            }
        } catch (error) {
            console.error('Error loading messages:', error);
        }
    }

    // Render messages
    renderMessages() {
        const messagesContainer = document.getElementById('chatMessages');
        if (!messagesContainer) return;

        messagesContainer.innerHTML = this.messages.map(message => this.createMessageHTML(message)).join('');
        
        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    // Create message HTML
    createMessageHTML(message) {
        const time = new Date(message.created_at).toLocaleTimeString();
        const isOwnMessage = message.user_id === this.getCurrentUserId();
        
        return `
            <div class="chat-message ${isOwnMessage ? 'own' : ''}">
                <div class="message-header">
                    <span class="message-author">${message.username || 'User'}</span>
                    <span class="message-time">${time}</span>
                </div>
                <div class="message-content">${this.formatMessage(message.message)}</div>
            </div>
        `;
    }

    // Format message content
    formatMessage(message) {
        // Convert URLs to links
        message = message.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>');
        
        // Convert line breaks to <br>
        message = message.replace(/\n/g, '<br>');
        
        return message;
    }

    // Send message
    async sendMessage() {
        const input = document.getElementById('chatMessageInput');
        if (!input || !input.value.trim() || !this.currentRoom) return;

        const message = input.value.trim();
        input.value = '';

        try {
            const response = await safeAPICall(api.post.bind(api, `/api/chat/rooms/${this.currentRoom}/messages`), {
                message: message,
                message_type: 'text'
            });

            if (response.success) {
                // Message will be added via WebSocket
                console.log('Message sent successfully');
            }
        } catch (error) {
            console.error('Error sending message:', error);
            // Restore message if send failed
            input.value = message;
        }
    }

    // Connect WebSocket for real-time updates
    connectWebSocket() {
        if (!wallet.isConnected) return;

        const wsUrl = `ws://localhost:8080/chat?token=${api.token}`;
        this.websocket = new WebSocket(wsUrl);

        this.websocket.onopen = () => {
            console.log('WebSocket connected');
            this.isConnected = true;
        };

        this.websocket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            this.handleWebSocketMessage(data);
        };

        this.websocket.onclose = () => {
            console.log('WebSocket disconnected');
            this.isConnected = false;
            // Attempt to reconnect after 5 seconds
            setTimeout(() => this.connectWebSocket(), 5000);
        };

        this.websocket.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
    }

    // Handle WebSocket messages
    handleWebSocketMessage(data) {
        switch (data.type) {
            case 'new_message':
                if (data.room_id === this.currentRoom) {
                    this.messages.push(data.message);
                    this.renderMessages();
                } else {
                    // Update unread count
                    this.updateUnreadCount(data.room_id);
                }
                break;
            case 'user_joined':
                this.showNotification(`${data.username} joined the room`);
                break;
            case 'user_left':
                this.showNotification(`${data.username} left the room`);
                break;
        }
    }

    // Show chat interface
    showChatInterface() {
        const chatContainer = document.getElementById('chatContainer');
        if (!chatContainer) return;

        chatContainer.innerHTML = `
            <div class="chat-interface">
                <div class="chat-header">
                    <h3>${this.getCurrentRoomName()}</h3>
                    <button class="btn btn-sm btn-secondary" onclick="chatManager.leaveRoom()">
                        <i class="fas fa-times"></i> Leave
                    </button>
                </div>
                <div class="chat-messages" id="chatMessages">
                    <!-- Messages will be rendered here -->
                </div>
                <div class="chat-input">
                    <div class="input-group">
                        <input type="text" id="chatMessageInput" 
                               placeholder="Type your message..." 
                               onkeypress="if(event.key === 'Enter') chatManager.sendMessage()">
                        <button class="btn btn-primary" onclick="chatManager.sendMessage()">
                            <i class="fas fa-paper-plane"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;

        this.renderMessages();
    }

    // Leave current room
    async leaveRoom() {
        if (!this.currentRoom) return;

        try {
            await safeAPICall(api.post.bind(api, `/api/chat/rooms/${this.currentRoom}/leave`));
            this.currentRoom = null;
            this.messages = [];
            this.renderRooms();
            
            // Hide chat interface
            const chatContainer = document.getElementById('chatContainer');
            if (chatContainer) {
                chatContainer.innerHTML = '<p>Select a room to start chatting</p>';
            }
        } catch (error) {
            console.error('Error leaving room:', error);
        }
    }

    // Get current room name
    getCurrentRoomName() {
        const room = this.rooms.find(r => r.id === this.currentRoom);
        return room ? room.name : 'Chat Room';
    }

    // Get current user ID
    getCurrentUserId() {
        // This would get the actual user ID from the authenticated session
        return 1; // Placeholder
    }

    // Update unread count
    updateUnreadCount(roomId) {
        const room = this.rooms.find(r => r.id === roomId);
        if (room) {
            room.unread_count = (room.unread_count || 0) + 1;
            this.renderRooms();
        }
    }

    // Show notification
    showNotification(message) {
        showToast(message, 'info');
    }

    // Setup event listeners
    setupEventListeners() {
        // Chat toggle button
        const chatToggle = document.getElementById('chatToggle');
        if (chatToggle) {
            chatToggle.addEventListener('click', () => {
                this.toggleChat();
            });
        }
    }

    // Toggle chat panel
    toggleChat() {
        const chatPanel = document.getElementById('chatPanel');
        if (chatPanel) {
            chatPanel.classList.toggle('active');
        }
    }

    // Initialize on wallet connection
    initOnConnection() {
        if (wallet.isConnected) {
            this.init();
        }
        
        wallet.on('connected', () => {
            this.init();
        });
    }
}

// Initialize chat manager
const chatManager = new ChatManager();

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    chatManager.initOnConnection();
});
