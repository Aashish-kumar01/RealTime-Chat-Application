import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Avatar } from '../common/Avatar';
import { formatConversationDate } from '../../utils/formatDate';
import { Users, Check, CheckCheck, Image as ImageIcon, FileText } from 'lucide-react';

export const ConversationItem = ({ conversation, isSelected, onClick }) => {
  const { user } = useAuth();
  const { isUserOnline } = useSocket();

  // Determine chat name and avatar
  let chatName = '';
  let chatAvatar = '';
  let isDirectChatOnline = false;

  if (conversation.isGroup) {
    chatName = conversation.groupName || 'Group Chat';
    chatAvatar = conversation.groupAvatar;
  } else {
    // Find the other participant in 1-on-1 chat
    const otherParticipant = conversation.participants.find(
      (p) => (p._id || p).toString() !== user?._id?.toString()
    );

    if (otherParticipant) {
      chatName = otherParticipant.name;
      chatAvatar = otherParticipant.profilePicture;
      isDirectChatOnline = isUserOnline(otherParticipant._id);
    } else {
      chatName = 'Direct Chat';
    }
  }

  // Last message preview formatting
  const latestMessage = conversation.latestMessage;
  let lastMessageText = 'No messages yet';
  let isLatestFromMe = false;

  if (latestMessage) {
    const senderId = latestMessage.sender?._id || latestMessage.sender;
    isLatestFromMe = senderId?.toString() === user?._id?.toString();

    if (latestMessage.isDeleted) {
      lastMessageText = 'This message was deleted';
    } else if (latestMessage.messageType === 'image') {
      lastMessageText = '📷 Photo';
    } else if (latestMessage.messageType === 'file') {
      lastMessageText = '📎 File attachment';
    } else {
      lastMessageText = latestMessage.content || '';
    }
  }

  const unreadCount = conversation.unreadCount || 0;

  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-all duration-150 select-none ${
        isSelected
          ? 'bg-primary-50 dark:bg-navy-800 border-l-4 border-primary-600 shadow-sm'
          : 'hover:bg-slate-100/80 dark:hover:bg-navy-900/60'
      }`}
    >
      {/* Avatar */}
      <div className="relative">
        <Avatar
          src={chatAvatar}
          name={chatName}
          size="md"
          showOnline={!conversation.isGroup}
          isOnline={isDirectChatOnline}
        />
        {conversation.isGroup && (
          <div className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-primary-600 text-white">
            <Users className="w-3 h-3" />
          </div>
        )}
      </div>

      {/* Info Middle */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <h4 className="text-sm font-semibold truncate text-slate-800 dark:text-slate-100">
            {chatName}
          </h4>
          {latestMessage && (
            <span className="text-[11px] text-slate-400 font-medium whitespace-nowrap ml-2">
              {formatConversationDate(latestMessage.createdAt || conversation.updatedAt)}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 truncate pr-2">
            {isLatestFromMe && latestMessage && !latestMessage.isDeleted && (
              <span className="text-slate-400 shrink-0">
                {latestMessage.readBy && latestMessage.readBy.length > 1 ? (
                  <CheckCheck className="w-3.5 h-3.5 text-primary-500 inline" />
                ) : (
                  <Check className="w-3.5 h-3.5 inline" />
                )}
              </span>
            )}
            <span className="truncate">{lastMessageText}</span>
          </div>

          {/* Unread Pill */}
          {unreadCount > 0 && (
            <span className="shrink-0 min-w-5 h-5 px-1.5 flex items-center justify-center text-[10px] font-bold rounded-full bg-primary-600 text-white shadow-sm shadow-primary-500/30">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

