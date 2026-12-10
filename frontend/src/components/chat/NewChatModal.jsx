import React, { useState, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { useSocket } from '../../context/SocketContext';
import { chatService } from '../../services/chatService';
import { Avatar } from '../common/Avatar';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { X, Search, UserPlus } from 'lucide-react';

export const NewChatModal = () => {
  const { isNewChatOpen, setIsNewChatOpen, startConversationWithUser } = useChat();
  const { isUserOnline } = useSocket();

  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isNewChatOpen) return;

    const fetchUsers = async () => {
      try {
        setLoading(true);
        const res = await chatService.getUsers(search);
        if (res.success && res.data) {
          setUsers(res.data);
        }
      } catch (err) {
        console.error('Failed to load users:', err);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchUsers, 250);
    return () => clearTimeout(timer);
  }, [isNewChatOpen, search]);

  if (!isNewChatOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-navy-800 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-100 dark:border-navy-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary-50 dark:bg-navy-800 text-primary-600 dark:text-primary-400">
              <UserPlus className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Start New Conversation
            </h3>
          </div>
          <button
            onClick={() => setIsNewChatOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-slate-100 dark:border-navy-800">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, username or email..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-navy-800 border-none text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              autoFocus
            />
          </div>
        </div>

        {/* Users list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {loading ? (
            <div className="p-8 flex justify-center">
              <LoadingSpinner />
            </div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No matching users found.
            </div>
          ) : (
            users.map((u) => {
              const online = isUserOnline(u._id);
              return (
                <div
                  key={u._id}
                  onClick={() => startConversationWithUser(u._id)}
                  className="flex items-center justify-between p-3 rounded-2xl hover:bg-slate-100 dark:hover:bg-navy-800 cursor-pointer transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={u.profilePicture}
                      name={u.name}
                      size="md"
                      showOnline
                      isOnline={online}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {u.name}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        @{u.username} • {online ? <span className="text-emerald-500">Online</span> : 'Offline'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                    Message
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

