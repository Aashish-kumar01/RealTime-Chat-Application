import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';
import { useToast } from './ToastContext';
import { chatService } from '../services/chatService';
import { messageService } from '../services/messageService';

const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const { socket } = useSocket();
  const { addToast } = useToast();

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});

  // Responsive & Modals State
  const [activeMobileTab, setActiveMobileTab] = useState('sidebar'); // 'sidebar' | 'chat' | 'info'
  const [isInfoPanelOpen, setIsInfoPanelOpen] = useState(true);
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [isNewGroupOpen, setIsNewGroupOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [mediaPreview, setMediaPreview] = useState(null);

  const selectedConvRef = useRef(selectedConversation);
  selectedConvRef.current = selectedConversation;

  // 1. Fetch conversations for user
  const fetchConversations = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoadingConversations(true);
      const res = await chatService.getConversations();
      if (res.success && res.data) {
        setConversations(res.data);
      }
    } catch (err) {
      console.error('[ChatContext] Failed to load conversations:', err.message);
    } finally {
      setLoadingConversations(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // 2. Fetch messages when selectedConversation changes
  const fetchMessages = useCallback(async (conversationId) => {
    if (!conversationId) return;
    try {
      setLoadingMessages(true);
      const res = await messageService.getMessages(conversationId);
      if (res.success && res.data) {
        setMessages(res.data);

        // Clear unread count for this conversation in list
        setConversations((prev) =>
          prev.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c))
        );
      }
    } catch (err) {
      console.error('[ChatContext] Failed to fetch messages:', err.message);
      addToast('Failed to load messages', 'error');
    } finally {
      setLoadingMessages(false);
    }
  }, [addToast]);

  // 3. Select active conversation
  const selectConversation = useCallback(
    (conv) => {
      setSelectedConversation(conv);
      setActiveMobileTab('chat');

      if (socket && conv) {
        // Leave previous room if any
        if (selectedConvRef.current && selectedConvRef.current._id !== conv._id) {
          socket.emit('leave_conversation', selectedConvRef.current._id);
        }
        // Join new conversation room
        socket.emit('join_conversation', conv._id);
      }

      if (conv) {
        fetchMessages(conv._id);
      } else {
        setMessages([]);
      }
    },
    [socket, fetchMessages]
  );

  // 4. Send Message (Text or Attachment)
  const sendMessage = async ({ content, file, messageType = 'text' }) => {
    if (!selectedConversation) return;

    try {
      const res = await messageService.sendMessage({
        conversationId: selectedConversation._id,
        content,
        file,
        messageType
      });

      if (res.success && res.data) {
        const newMessage = res.data;

        // Append to current messages
        setMessages((prev) => [...prev, newMessage]);

        // Broadcast to WebSocket
        if (socket) {
          socket.emit('send_message', newMessage);
        }

        // Update latest message in conversations list
        setConversations((prev) => {
          const updated = prev.filter((c) => c._id !== selectedConversation._id);
          const currentConv = prev.find((c) => c._id === selectedConversation._id) || selectedConversation;
          return [{ ...currentConv, latestMessage: newMessage, updatedAt: new Date().toISOString() }, ...updated];
        });

        return newMessage;
      }
    } catch (err) {
      console.error('[ChatContext] Send message error:', err.message);
      addToast(err.response?.data?.message || 'Failed to send message', 'error');
      throw err;
    }
  };

  // 5. Delete Message
  const deleteMessage = async (messageId) => {
    try {
      const res = await messageService.deleteMessage(messageId);
      if (res.success && res.data) {
        setMessages((prev) =>
          prev.map((m) =>
            m._id === messageId
              ? { ...m, isDeleted: true, content: 'This message was deleted', attachments: [] }
              : m
          )
        );
        addToast('Message deleted', 'info');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete message', 'error');
    }
  };

  // 6. Access or start conversation with a user
  const startConversationWithUser = async (targetUserId) => {
    try {
      const res = await chatService.accessConversation(targetUserId);
      if (res.success && res.data) {
        const newOrExistingConv = res.data;
        setConversations((prev) => {
          const exists = prev.find((c) => c._id === newOrExistingConv._id);
          return exists ? prev : [newOrExistingConv, ...prev];
        });
        selectConversation(newOrExistingConv);
        setIsNewChatOpen(false);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to open conversation', 'error');
    }
  };

  // 7. Create Group Chat
  const createGroupChat = async ({ name, users, groupAvatar }) => {
    try {
      const res = await chatService.createGroup({ name, users, groupAvatar });
      if (res.success && res.data) {
        const group = res.data;
        setConversations((prev) => [group, ...prev]);
        selectConversation(group);
        setIsNewGroupOpen(false);
        addToast(`Group "${group.groupName}" created!`, 'success');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create group', 'error');
      throw err;
    }
  };

  // 8. Typing indicator triggers
  const setTyping = (isTyping) => {
    if (!socket || !selectedConversation || !user) return;
    const event = isTyping ? 'typing' : 'stop_typing';
    socket.emit(event, {
      conversationId: selectedConversation._id,
      user: {
        _id: user._id,
        name: user.name,
        username: user.username
      }
    });
  };

  // 9. Socket real-time event listeners
  useEffect(() => {
    if (!socket) return;

    // Incoming message in room
    const handleReceiveMessage = (newMessage) => {
      const currentSelected = selectedConvRef.current;

      if (currentSelected && currentSelected._id === newMessage.conversation._id) {
        // We are currently viewing this conversation
        setMessages((prev) => {
          if (prev.some((m) => m._id === newMessage._id)) return prev;
          return [...prev, newMessage];
        });

        // Notify server that message is read
        socket.emit('message_read', {
          messageId: newMessage._id,
          conversationId: currentSelected._id,
          readByUserId: user?._id
        });
      } else {
        // Notification for other conversation
        setConversations((prev) =>
          prev.map((c) => {
            if (c._id === newMessage.conversation._id) {
              return {
                ...c,
                latestMessage: newMessage,
                unreadCount: (c.unreadCount || 0) + 1,
                updatedAt: new Date().toISOString()
              };
            }
            return c;
          })
        );
      }

      // Reorder conversations list to show newest on top
      setConversations((prev) => {
        const matching = prev.find((c) => c._id === newMessage.conversation._id);
        if (!matching) {
          fetchConversations();
          return prev;
        }
        const rest = prev.filter((c) => c._id !== newMessage.conversation._id);
        return [{ ...matching, latestMessage: newMessage, updatedAt: new Date().toISOString() }, ...rest];
      });
    };

    // Notification arrived while user might not have joined the room yet
    const handleNotification = ({ conversationId, message }) => {
      const currentSelected = selectedConvRef.current;
      if (!currentSelected || currentSelected._id !== conversationId) {
        addToast(`New message from ${message.sender.name}: ${message.content || 'Attachment'}`, 'info');
        setConversations((prev) => {
          const conv = prev.find((c) => c._id === conversationId);
          if (conv) {
            const rest = prev.filter((c) => c._id !== conversationId);
            return [
              {
                ...conv,
                latestMessage: message,
                unreadCount: (conv.unreadCount || 0) + 1,
                updatedAt: new Date().toISOString()
              },
              ...rest
            ];
          } else {
            fetchConversations();
            return prev;
          }
        });
      }
    };

    // Typing listener
    const handleTyping = ({ conversationId, user: typingUser }) => {
      setTypingUsers((prev) => {
        const currentList = prev[conversationId] || [];
        if (currentList.some((u) => u._id === typingUser._id)) return prev;
        return {
          ...prev,
          [conversationId]: [...currentList, typingUser]
        };
      });
    };

    // Stop typing listener
    const handleStopTyping = ({ conversationId, user: typingUser }) => {
      setTypingUsers((prev) => {
        const currentList = prev[conversationId] || [];
        return {
          ...prev,
          [conversationId]: currentList.filter((u) => u._id !== typingUser._id)
        };
      });
    };

    // Message Read listener
    const handleMessageRead = ({ conversationId, readByUserId }) => {
      if (selectedConvRef.current && selectedConvRef.current._id === conversationId) {
        setMessages((prev) =>
          prev.map((msg) => {
            if (msg.readBy && !msg.readBy.some((u) => (u._id || u) === readByUserId)) {
              return { ...msg, readBy: [...msg.readBy, { _id: readByUserId }] };
            }
            return msg;
          })
        );
      }
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('new_message_notification', handleNotification);
    socket.on('typing', handleTyping);
    socket.on('stop_typing', handleStopTyping);
    socket.on('message_read', handleMessageRead);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('new_message_notification', handleNotification);
      socket.off('typing', handleTyping);
      socket.off('stop_typing', handleStopTyping);
      socket.off('message_read', handleMessageRead);
    };
  }, [socket, user?._id, fetchConversations, addToast]);

  return (
    <ChatContext.Provider
      value={{
        conversations,
        selectedConversation,
        messages,
        loadingConversations,
        loadingMessages,
        typingUsers,
        activeMobileTab,
        setActiveMobileTab,
        isInfoPanelOpen,
        setIsInfoPanelOpen,
        isNewChatOpen,
        setIsNewChatOpen,
        isNewGroupOpen,
        setIsNewGroupOpen,
        isProfileOpen,
        setIsProfileOpen,
        mediaPreview,
        setMediaPreview,
        selectConversation,
        sendMessage,
        deleteMessage,
        startConversationWithUser,
        createGroupChat,
        setTyping,
        fetchConversations
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used within ChatProvider');
  return context;
};

