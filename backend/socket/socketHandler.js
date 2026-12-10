import User from '../models/User.js';
import Message from '../models/Message.js';

// Map of userId -> Set of active socket IDs
const onlineUsers = new Map();

export const initSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`[Socket] New connection established: ${socket.id}`);

    let authenticatedUserId = null;

    // 1. Setup / Authenticate Socket Connection
    socket.on('setup', async (userData) => {
      if (!userData || !userData._id) return;
      authenticatedUserId = userData._id.toString();

      socket.join(authenticatedUserId);
      console.log(`[Socket] User joined personal room: ${authenticatedUserId}`);

      // Track online socket ID
      if (!onlineUsers.has(authenticatedUserId)) {
        onlineUsers.set(authenticatedUserId, new Set());
      }
      onlineUsers.get(authenticatedUserId).add(socket.id);

      // Update user online status in database
      try {
        await User.findByIdAndUpdate(authenticatedUserId, { isOnline: true });
      } catch (err) {
        console.error(`[Socket] Error updating user online status: ${err.message}`);
      }

      // Notify caller
      socket.emit('connected');

      // Broadcast online status and current list to all connected clients
      const onlineUserIds = Array.from(onlineUsers.keys());
      io.emit('online_users', onlineUserIds);
      io.emit('user_online', {
        userId: authenticatedUserId,
        name: userData.name
      });
    });

    // 2. Request current online users
    socket.on('get_online_users', () => {
      socket.emit('online_users', Array.from(onlineUsers.keys()));
    });

    // 3. Join Conversation Room
    socket.on('join_conversation', (room) => {
      if (!room) return;
      const roomId = room.toString();
      socket.join(roomId);
      console.log(`[Socket] Socket ${socket.id} joined conversation room: ${roomId}`);
    });

    // 4. Leave Conversation Room
    socket.on('leave_conversation', (room) => {
      if (!room) return;
      const roomId = room.toString();
      socket.leave(roomId);
      console.log(`[Socket] Socket ${socket.id} left conversation room: ${roomId}`);
    });

    // 5. Typing Indicators
    socket.on('typing', ({ conversationId, user }) => {
      if (!conversationId) return;
      socket.in(conversationId.toString()).emit('typing', { conversationId: conversationId.toString(), user });
    });

    socket.on('stop_typing', ({ conversationId, user }) => {
      if (!conversationId) return;
      socket.in(conversationId.toString()).emit('stop_typing', { conversationId: conversationId.toString(), user });
    });

    // 6. Real-time Message Delivery
    socket.on('send_message', (newMessageReceived) => {
      if (!newMessageReceived || !newMessageReceived.conversation) return;

      const conversation = newMessageReceived.conversation;
      if (!conversation.participants) return;

      const convId = (conversation._id || conversation).toString();
      const senderId = (newMessageReceived.sender?._id || newMessageReceived.sender).toString();

      // Broadcast to everyone in the conversation room
      socket.to(convId).emit('receive_message', newMessageReceived);

      // Also deliver notification to participants' personal rooms (in case they haven't opened the room yet)
      conversation.participants.forEach((participant) => {
        const participantId = (participant._id || participant).toString();
        if (participantId === senderId) return;

        socket.to(participantId).emit('new_message_notification', {
          conversationId: convId,
          message: newMessageReceived
        });
      });
    });

    // 7. Read Receipts and Delivery Events
    socket.on('message_read', async ({ messageId, conversationId, readByUserId }) => {
      if (!conversationId) return;
      const convId = conversationId.toString();

      // Broadcast read receipt to others in room
      socket.to(convId).emit('message_read', {
        messageId,
        conversationId: convId,
        readByUserId
      });

      // Persist in DB immediately
      if (messageId && readByUserId) {
        try {
          await Message.findByIdAndUpdate(messageId, {
            $addToSet: { readBy: readByUserId }
          });
        } catch (dbErr) {
          console.error(`[Socket] Failed to mark message read in DB: ${dbErr.message}`);
        }
      }
    });

    // 8. Disconnect Handler
    socket.on('disconnect', async () => {
      console.log(`[Socket] Disconnected: ${socket.id}`);

      if (authenticatedUserId && onlineUsers.has(authenticatedUserId)) {
        const userSockets = onlineUsers.get(authenticatedUserId);
        userSockets.delete(socket.id);

        if (userSockets.size === 0) {
          onlineUsers.delete(authenticatedUserId);
          const now = new Date();

          try {
            await User.findByIdAndUpdate(authenticatedUserId, {
              isOnline: false,
              lastSeen: now
            });
          } catch (err) {
            console.error(`[Socket] Error updating user offline status: ${err.message}`);
          }

          io.emit('user_offline', {
            userId: authenticatedUserId,
            lastSeen: now
          });
          io.emit('online_users', Array.from(onlineUsers.keys()));
        }
      }
    });
  });
};

