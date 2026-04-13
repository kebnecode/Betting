<?php

namespace App\Controllers;

use App\Models\ChatRoom;
use App\Models\ChatMessage;
use App\Models\ChatRoomMember;

class ChatController {
    private $chatRoomModel;
    private $chatMessageModel;
    private $chatRoomMemberModel;

    public function __construct() {
        $this->chatRoomModel = new ChatRoom();
        $this->chatMessageModel = new ChatMessage();
        $this->chatRoomMemberModel = new ChatRoomMember();
    }

    public function getRooms() {
        try {
            $userId = $this->getUserIdFromToken();
            $rooms = $this->chatRoomModel->getAccessibleRooms($userId);
            
            echo json_encode([
                'success' => true,
                'data' => $rooms
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to load chat rooms'
            ]);
        }
    }

    public function getRoomMessages($roomId) {
        try {
            $userId = $this->getUserIdFromToken();
            
            // Check if user is member of the room
            if (!$this->chatRoomMemberModel->isMember($roomId, $userId)) {
                http_response_code(403);
                echo json_encode([
                    'success' => false,
                    'message' => 'Access denied to this room'
                ]);
                return;
            }

            $messages = $this->chatMessageModel->getRoomMessages($roomId, 50);
            
            echo json_encode([
                'success' => true,
                'data' => $messages
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to load messages'
            ]);
        }
    }

    public function sendMessage($roomId) {
        try {
            $userId = $this->getUserIdFromToken();
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$this->chatRoomMemberModel->isMember($roomId, $userId)) {
                http_response_code(403);
                echo json_encode([
                    'success' => false,
                    'message' => 'Access denied to this room'
                ]);
                return;
            }

            if (!isset($input['message']) || empty(trim($input['message']))) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => 'Message cannot be empty'
                ]);
                return;
            }

            $messageData = [
                'room_id' => $roomId,
                'user_id' => $userId,
                'message' => htmlspecialchars(trim($input['message'])),
                'message_type' => $input['message_type'] ?? 'text'
            ];

            $messageId = $this->chatMessageModel->create($messageData);
            $message = $this->chatMessageModel->findById($messageId);

            // Update last read time for user
            $this->chatRoomMemberModel->updateLastRead($roomId, $userId);

            // Send real-time notification (WebSocket implementation would go here)
            $this->broadcastMessage($roomId, $message);

            echo json_encode([
                'success' => true,
                'data' => $message
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to send message'
            ]);
        }
    }

    public function joinRoom($roomId) {
        try {
            $userId = $this->getUserIdFromToken();
            
            if ($this->chatRoomMemberModel->isMember($roomId, $userId)) {
                echo json_encode([
                    'success' => false,
                    'message' => 'Already a member of this room'
                ]);
                return;
            }

            $memberData = [
                'room_id' => $roomId,
                'user_id' => $userId,
                'role' => 'member'
            ];

            $this->chatRoomMemberModel->create($memberData);

            echo json_encode([
                'success' => true,
                'message' => 'Joined room successfully'
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to join room'
            ]);
        }
    }

    public function leaveRoom($roomId) {
        try {
            $userId = $this->getUserIdFromToken();
            
            if (!$this->chatRoomMemberModel->isMember($roomId, $userId)) {
                echo json_encode([
                    'success' => false,
                    'message' => 'Not a member of this room'
                ]);
                return;
            }

            $this->chatRoomMemberModel->removeMember($roomId, $userId);

            echo json_encode([
                'success' => true,
                'message' => 'Left room successfully'
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to leave room'
            ]);
        }
    }

    private function getUserIdFromToken() {
        // Implementation would extract user ID from JWT token
        // For now, return a placeholder
        return 1;
    }

    private function broadcastMessage($roomId, $message) {
        // WebSocket implementation would go here
        // For now, just log the message
        error_log("Broadcasting message to room {$roomId}: " . json_encode($message));
    }
}
