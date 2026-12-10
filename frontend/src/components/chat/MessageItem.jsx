import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { formatMessageTime, formatFileSize } from '../../utils/formatDate';
import { Check, CheckCheck, Trash2, FileText, Download, Ban } from 'lucide-react';

export const MessageItem = ({ message, isGroup = false }) => {
  const { user } = useAuth();
  const { deleteMessage, setMediaPreview } = useChat();
  const [showOptions, setShowOptions] = useState(false);

  const isMe = (message.sender?._id || message.sender)?.toString() === user?._id?.toString();
  const senderName = message.sender?.name || 'User';

  // Read status: if readBy array has more than 1 user (or has users other than sender)
  const isRead =
    message.readBy &&
    message.readBy.some(
      (r) => (r._id || r)?.toString() !== (message.sender?._id || message.sender)?.toString()
    );

  const handleDelete = () => {
    if (window.confirm('Delete this message for everyone?')) {
      deleteMessage(message._id);
    }
  };

  return (
    <div
      onMouseEnter={() => setShowOptions(true)}
      onMouseLeave={() => setShowOptions(false)}
      className={`group flex items-end gap-2 mb-3 relative ${isMe ? 'justify-end' : 'justify-start'}`}
    >
      {/* Delete button (sender only) */}
      {isMe && !message.isDeleted && showOptions && (
        <button
          onClick={handleDelete}
          className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition opacity-0 group-hover:opacity-100"
          title="Delete message"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}

      {/* Message Bubble Container */}
      <div
        className={`max-w-[75%] sm:max-w-[65%] md:max-w-[55%] rounded-2xl px-4 py-2.5 shadow-sm transition-all duration-150 relative ${
          isMe
            ? 'bg-primary-600 text-white rounded-br-none'
            : 'bg-white dark:bg-navy-800 text-slate-800 dark:text-slate-100 rounded-bl-none border border-slate-100 dark:border-navy-700'
        }`}
      >
        {/* In group chats, display sender's name on received messages */}
        {!isMe && isGroup && (
          <p className="text-[11px] font-bold text-primary-600 dark:text-primary-400 mb-1">
            {senderName}
          </p>
        )}

        {/* Deleted Message State */}
        {message.isDeleted ? (
          <div className="flex items-center gap-2 italic text-sm opacity-70">
            <Ban className="w-4 h-4" />
            <span>This message was deleted</span>
          </div>
        ) : (
          <>
            {/* Attachments Display */}
            {message.attachments && message.attachments.length > 0 && (
              <div className="space-y-2 mb-2">
                {message.attachments.map((file, idx) => {
                  const isImage = file.fileType?.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(file.fileUrl);

                  if (isImage) {
                    return (
                      <div
                        key={idx}
                        onClick={() => setMediaPreview({ url: file.fileUrl, name: file.fileName })}
                        className="rounded-xl overflow-hidden cursor-pointer hover:opacity-95 transition max-h-60 bg-black/5"
                      >
                        <img
                          src={file.fileUrl}
                          alt={file.fileName}
                          className="w-full h-auto object-cover max-h-64 rounded-xl"
                          loading="lazy"
                        />
                      </div>
                    );
                  }

                  // Non-image file card
                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border ${
                        isMe
                          ? 'bg-white/10 border-white/20 text-white'
                          : 'bg-slate-50 dark:bg-navy-900 border-slate-200 dark:border-navy-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-5 h-5 shrink-0 opacity-80" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium truncate max-w-[160px] sm:max-w-[200px]">
                            {file.fileName}
                          </p>
                          <span className="text-[10px] opacity-70">
                            {formatFileSize(file.fileSize)}
                          </span>
                        </div>
                      </div>
                      <a
                        href={file.fileUrl}
                        download={file.fileName}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`p-1.5 rounded-lg transition shrink-0 ${
                          isMe
                            ? 'hover:bg-white/20'
                            : 'hover:bg-slate-200 dark:hover:bg-navy-800'
                        }`}
                        title="Download attachment"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Text Content */}
            {message.content && (
              <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                {message.content}
              </p>
            )}
          </>
        )}

        {/* Footer: Timestamp and Status ticks */}
        <div
          className={`flex items-center justify-end gap-1 text-[10px] mt-1 select-none ${
            isMe ? 'text-primary-200' : 'text-slate-400'
          }`}
        >
          <span>{formatMessageTime(message.createdAt)}</span>
          {isMe && !message.isDeleted && (
            <span>
              {isRead ? (
                <CheckCheck className="w-3.5 h-3.5 text-sky-200" title="Read" />
              ) : (
                <Check className="w-3.5 h-3.5" title="Sent" />
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

