import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { chatService } from '../../services/chatService';
import { Avatar } from '../common/Avatar';
import { formatLastSeen, formatFileSize } from '../../utils/formatDate';
import {
  X,
  Mail,
  AtSign,
  Shield,
  FileText,
  Download,
  LogOut,
  Edit2,
  UserMinus
} from 'lucide-react';

export const InfoPanel = () => {
  const { user } = useAuth();
  const {
    selectedConversation,
    selectConversation,
    fetchConversations,
    messages,
    setIsInfoPanelOpen,
    setMediaPreview
  } = useChat();
  const { isUserOnline } = useSocket();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('info'); // 'info' | 'media' | 'files'
  const [isEditingName, setIsEditingName] = useState(false);
  const [newGroupName, setNewGroupName] = useState(selectedConversation?.groupName || '');

  if (!selectedConversation) return null;

  // Extract media and files from messages
  const mediaList = [];
  const fileList = [];

  messages.forEach((m) => {
    if (m.attachments && m.attachments.length > 0 && !m.isDeleted) {
      m.attachments.forEach((att) => {
        const isImg = att.fileType?.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(att.fileUrl);
        if (isImg) {
          mediaList.push({ ...att, messageId: m._id, createdAt: m.createdAt });
        } else {
          fileList.push({ ...att, messageId: m._id, createdAt: m.createdAt });
        }
      });
    }
  });

  // Determine user info
  let otherUser = null;
  if (!selectedConversation.isGroup) {
    otherUser = selectedConversation.participants?.find(
      (p) => (p._id || p)?.toString() !== user?._id?.toString()
    );
  }

  const isGroup = selectedConversation.isGroup;
  const isOnline = otherUser ? isUserOnline(otherUser._id) : false;
  const isCurrentAdmin =
    isGroup &&
    (selectedConversation.groupAdmin?._id
      ? selectedConversation.groupAdmin._id.toString() === user?._id?.toString()
      : selectedConversation.groupAdmin?.toString() === user?._id?.toString());

  // Handle group rename
  const handleRenameGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim() || newGroupName === selectedConversation.groupName) {
      setIsEditingName(false);
      return;
    }
    try {
      const res = await chatService.renameGroup(selectedConversation._id, newGroupName.trim());
      if (res.success && res.data) {
        selectConversation(res.data);
        fetchConversations();
        addToast('Group name updated', 'success');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to rename group', 'error');
    } finally {
      setIsEditingName(false);
    }
  };

  // Handle leave group
  const handleLeaveGroup = async () => {
    if (!window.confirm('Are you sure you want to leave this group?')) return;
    try {
      const res = await chatService.removeFromGroup(selectedConversation._id, user._id);
      if (res.success) {
        addToast('You left the group', 'info');
        selectConversation(null);
        fetchConversations();
        setIsInfoPanelOpen(false);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to leave group', 'error');
    }
  };

  // Handle remove member (admin only)
  const handleRemoveMember = async (memberId, memberName) => {
    if (!window.confirm(`Remove ${memberName} from this group?`)) return;
    try {
      const res = await chatService.removeFromGroup(selectedConversation._id, memberId);
      if (res.success && res.data) {
        selectConversation(res.data);
        fetchConversations();
        addToast(`${memberName} removed from group`, 'success');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to remove member', 'error');
    }
  };

  return (
    <div className="w-80 lg:w-88 h-full bg-white dark:bg-navy-900 border-l border-slate-200 dark:border-navy-800 flex flex-col shrink-0 overflow-y-auto">
      {/* Header */}
      <div className="h-16 px-4 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
          {isGroup ? 'Group Information' : 'Contact Details'}
        </h3>
        <button
          onClick={() => setIsInfoPanelOpen(false)}
          className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Profile Info Card */}
      <div className="p-6 flex flex-col items-center text-center border-b border-slate-100 dark:border-navy-800">
        <Avatar
          src={isGroup ? selectedConversation.groupAvatar : otherUser?.profilePicture}
          name={isGroup ? selectedConversation.groupName : otherUser?.name}
          size="xl"
          showOnline={!isGroup}
          isOnline={isOnline}
          className="mb-4"
        />

        {isGroup && isEditingName ? (
          <form onSubmit={handleRenameGroup} className="flex items-center gap-2 w-full max-w-xs mb-2">
            <input
              type="text"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              className="w-full px-2 py-1 text-sm border rounded-lg bg-slate-50 dark:bg-navy-800 border-slate-300 dark:border-navy-700"
              autoFocus
            />
            <button
              type="submit"
              className="px-2 py-1 text-xs font-bold bg-primary-600 text-white rounded-lg"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setIsEditingName(false)}
              className="px-2 py-1 text-xs bg-slate-200 dark:bg-navy-700 text-slate-600 dark:text-slate-300 rounded-lg"
            >
              Cancel
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2">
            <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {isGroup ? selectedConversation.groupName : otherUser?.name}
            </h4>
            {isGroup && (
              <button
                onClick={() => {
                  setNewGroupName(selectedConversation.groupName || '');
                  setIsEditingName(true);
                }}
                className="text-slate-400 hover:text-primary-600 p-1"
                title="Rename Group"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {isGroup ? (
            `${selectedConversation.participants?.length || 0} participants`
          ) : isOnline ? (
            <span className="text-emerald-500 font-semibold">Online</span>
          ) : (
            `Last seen ${formatLastSeen(otherUser?.lastSeen)}`
          )}
        </p>

        {!isGroup && otherUser?.status && (
          <p className="text-xs italic text-slate-600 dark:text-slate-300 mt-3 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-800/60 max-w-full break-words">
            "{otherUser.status}"
          </p>
        )}
      </div>

      {/* Tab Switcher */}
      <div className="flex border-b border-slate-100 dark:border-navy-800 px-4 pt-2">
        <button
          onClick={() => setActiveTab('info')}
          className={`flex-1 pb-3 text-xs font-semibold border-b-2 transition ${
            activeTab === 'info'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          Details
        </button>
        <button
          onClick={() => setActiveTab('media')}
          className={`flex-1 pb-3 text-xs font-semibold border-b-2 transition ${
            activeTab === 'media'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          Media ({mediaList.length})
        </button>
        <button
          onClick={() => setActiveTab('files')}
          className={`flex-1 pb-3 text-xs font-semibold border-b-2 transition ${
            activeTab === 'files'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          Files ({fileList.length})
        </button>
      </div>

      {/* Tab Content */}
      <div className="p-4 flex-1">
        {activeTab === 'info' && (
          <div className="space-y-4">
            {isGroup ? (
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Participants ({selectedConversation.participants?.length || 0})
                </h5>
                <div className="space-y-2">
                  {selectedConversation.participants?.map((participant) => {
                    const isSelf = participant._id?.toString() === user?._id?.toString();
                    const isAdmin = selectedConversation.groupAdmin?._id
                      ? selectedConversation.groupAdmin._id.toString() === participant._id.toString()
                      : selectedConversation.groupAdmin?.toString() === participant._id.toString();
                    const userOnline = isUserOnline(participant._id);

                    return (
                      <div
                        key={participant._id}
                        className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-navy-800 transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar
                            src={participant.profilePicture}
                            name={participant.name}
                            size="sm"
                            showOnline
                            isOnline={userOnline}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                              {participant.name} {isSelf && '(You)'}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              @{participant.username}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isAdmin && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-100 dark:bg-navy-700 text-primary-700 dark:text-primary-300">
                              <Shield className="w-3 h-3" />
                              Admin
                            </span>
                          )}

                          {isCurrentAdmin && !isSelf && (
                            <button
                              onClick={() => handleRemoveMember(participant._id, participant.name)}
                              className="text-slate-400 hover:text-rose-500 p-1"
                              title="Remove member"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Leave Group Button */}
                <div className="pt-6 border-t border-slate-100 dark:border-navy-800 mt-6">
                  <button
                    onClick={handleLeaveGroup}
                    className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/30 transition text-xs font-semibold"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Leave Group</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-navy-800/60">
                  <AtSign className="w-4 h-4 text-slate-400" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Username</span>
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      @{otherUser?.username}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-navy-800/60">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Email</span>
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                      {otherUser?.email}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Media Gallery Tab */}
        {activeTab === 'media' && (
          <div>
            {mediaList.length === 0 ? (
              <p className="text-xs text-center text-slate-400 py-8">No shared photos or media</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {mediaList.map((m, idx) => (
                  <div
                    key={idx}
                    onClick={() => setMediaPreview({ url: m.fileUrl, name: m.fileName })}
                    className="aspect-square rounded-xl overflow-hidden cursor-pointer hover:opacity-90 bg-slate-100 dark:bg-navy-800"
                  >
                    <img src={m.fileUrl} alt={m.fileName} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Files Tab */}
        {activeTab === 'files' && (
          <div className="space-y-2">
            {fileList.length === 0 ? (
              <p className="text-xs text-center text-slate-400 py-8">No shared documents</p>
            ) : (
              fileList.map((f, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 dark:border-navy-800 bg-slate-50/50 dark:bg-navy-800/50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-primary-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[140px]">
                        {f.fileName}
                      </p>
                      <span className="text-[10px] text-slate-400">
                        {formatFileSize(f.fileSize)}
                      </span>
                    </div>
                  </div>
                  <a
                    href={f.fileUrl}
                    download={f.fileName}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-navy-700"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
