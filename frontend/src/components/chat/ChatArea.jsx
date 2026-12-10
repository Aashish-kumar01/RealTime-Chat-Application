import React, { useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useSocket } from '../../context/SocketContext';
import { Avatar } from '../common/Avatar';
import { MessageItem } from './MessageItem';
import { MessageInput } from './MessageInput';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { formatLastSeen } from '../../utils/formatDate';
import {
  ArrowLeft,
  Info,
  MessageSquare,
  Users,
  ShieldAlert,
  Sparkles
} from 'lucide-react';

export const ChatArea = () => {
  const { user } = useAuth();
  const {
    selectedConversation,
    messages,
    loadingMessages,
    typingUsers,
    setActiveMobileTab,
    isInfoPanelOpen,
    setIsInfoPanelOpen
  } = useChat();
  const { isUserOnline } = useSocket();

  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of messages
  const scrollToBottom = (behavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    scrollToBottom('auto');
  }, [selectedConversation?._id]);

  useEffect(() => {
    scrollToBottom('smooth');
  }, [messages, typingUsers]);

  // Empty state when no conversation is selected
  if (!selectedConversation) {
    return (
      <div className="flex-1 h-full flex flex-col items-center justify-center p-8 text-center bg-slate-50/50 dark:bg-navy-950">
        <div className="max-w-md flex flex-col items-center">
          <div className="w-20 h-20 mb-6 rounded-3xl bg-primary-50 dark:bg-navy-900 border border-primary-100 dark:border-navy-800 flex items-center justify-center text-primary-600 dark:text-primary-400 shadow-inner">
            <MessageSquare className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">
            Select a conversation
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
            Choose an existing chat from the sidebar or click <span className="font-semibold text-primary-600 dark:text-primary-400">"New Chat"</span> to search for registered users and start messaging in real-time.
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-200/60 dark:bg-navy-900 border border-slate-300/60 dark:border-navy-800 text-xs text-slate-600 dark:text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-primary-500" />
            <span>Real-Time WebSocket Protocol Connected</span>
          </div>
        </div>
      </div>
    );
  }

  // Determine chat name, avatar, and active status
  let chatName = '';
  let chatAvatar = '';
  let statusText = '';
  let isOnline = false;

  if (selectedConversation.isGroup) {
    chatName = selectedConversation.groupName || 'Group Chat';
    chatAvatar = selectedConversation.groupAvatar;
    const count = selectedConversation.participants?.length || 0;
    statusText = `${count} members`;
  } else {
    const otherUser = selectedConversation.participants?.find(
      (p) => (p._id || p)?.toString() !== user?._id?.toString()
    );
    if (otherUser) {
      chatName = otherUser.name;
      chatAvatar = otherUser.profilePicture;
      isOnline = isUserOnline(otherUser._id);
      statusText = isOnline ? 'Online' : `Last seen ${formatLastSeen(otherUser.lastSeen)}`;
    }
  }

  // Active typing participants for this conversation
  const currentTyping = (typingUsers[selectedConversation._id] || []).filter(
    (u) => u._id?.toString() !== user?._id?.toString()
  );

  return (
    <div className="flex-1 h-full flex flex-col bg-slate-50 dark:bg-navy-950 border-r border-slate-200 dark:border-navy-800 min-w-0">
      {/* Header */}
      <div className="h-16 px-4 bg-white dark:bg-navy-900 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between z-10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {/* Mobile Back Button */}
          <button
            onClick={() => setActiveMobileTab('sidebar')}
            className="md:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800"
            title="Back to chats"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <Avatar
            src={chatAvatar}
            name={chatName}
            size="md"
            showOnline={!selectedConversation.isGroup}
            isOnline={isOnline}
          />

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
              {chatName}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {currentTyping.length > 0 ? (
                <span className="text-primary-600 dark:text-primary-400 font-medium animate-pulse">
                  {currentTyping.map((u) => u.name).join(', ')} typing...
                </span>
              ) : (
                <span className={isOnline ? 'text-emerald-500 font-medium' : ''}>
                  {statusText}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsInfoPanelOpen(!isInfoPanelOpen)}
            className={`p-2 rounded-xl transition ${
              isInfoPanelOpen
                ? 'bg-primary-50 dark:bg-navy-800 text-primary-600 dark:text-primary-400'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800'
            }`}
            title="View Details"
          >
            <Info className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1">
        {loadingMessages ? (
          <div className="h-full flex items-center justify-center">
            <LoadingSpinner size="lg" />
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
            <MessageSquare className="w-12 h-12 mb-3 stroke-1 opacity-50" />
            <p className="text-sm font-medium">No messages in this conversation yet.</p>
            <p className="text-xs mt-1">Send a greeting to start the thread!</p>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageItem
              key={msg._id}
              message={msg}
              isGroup={selectedConversation.isGroup}
            />
          ))
        )}

        {/* Typing indicator bubble */}
        {currentTyping.length > 0 && (
          <div className="flex items-center gap-2 py-2">
            <div className="bg-white dark:bg-navy-800 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm border border-slate-100 dark:border-navy-700 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-primary-500 animate-typing-1" />
              <span className="w-2 h-2 rounded-full bg-primary-500 animate-typing-2" />
              <span className="w-2 h-2 rounded-full bg-primary-500 animate-typing-3" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <MessageInput />
    </div>
  );
};

