import React, { useState, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { useToast } from '../../context/ToastContext';
import { chatService } from '../../services/chatService';
import { Avatar } from '../common/Avatar';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { X, Users, Search, Check } from 'lucide-react';

export const NewGroupModal = () => {
  const { isNewGroupOpen, setIsNewGroupOpen, createGroupChat } = useChat();
  const { addToast } = useToast();

  const [groupName, setGroupName] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isNewGroupOpen) return;

    const fetchUsers = async () => {
      try {
        setLoading(true);
        const res = await chatService.getUsers(search);
        if (res.success && res.data) {
          setUsers(res.data);
        }
      } catch (err) {
        console.error('Failed to load users for group:', err);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchUsers, 250);
    return () => clearTimeout(timer);
  }, [isNewGroupOpen, search]);

  if (!isNewGroupOpen) return null;

  const toggleUser = (userId) => {
    setSelectedUsers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) {
      addToast('Please enter a group name', 'error');
      return;
    }
    if (selectedUsers.length < 1) {
      addToast('Select at least 1 other participant to create a group', 'error');
      return;
    }

    try {
      setSubmitting(true);
      await createGroupChat({
        name: groupName.trim(),
        users: selectedUsers
      });
      // Reset
      setGroupName('');
      setSelectedUsers([]);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-navy-800 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-100 dark:border-navy-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary-50 dark:bg-navy-800 text-primary-600 dark:text-primary-400">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Create Group Chat
            </h3>
          </div>
          <button
            onClick={() => setIsNewGroupOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Inputs */}
        <form onSubmit={handleCreate} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-4 space-y-3 border-b border-slate-100 dark:border-navy-800">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Group Name
              </label>
              <input
                type="text"
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. Engineering Team, Weekend Vibes..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-800 bg-slate-50 dark:bg-navy-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* Selected members pill badges */}
            {selectedUsers.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedUsers.map((id) => {
                  const u = users.find((user) => user._id === id);
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-100 dark:bg-navy-800 text-primary-700 dark:text-primary-300"
                    >
                      <span>{u?.name || 'User'}</span>
                      <button
                        type="button"
                        onClick={() => toggleUser(id)}
                        className="hover:text-primary-900"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Search users */}
            <div className="relative pt-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter users to add..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-100 dark:bg-navy-800 text-xs border-none focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>
          </div>

          {/* User selector list */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {loading ? (
              <div className="p-6 flex justify-center">
                <LoadingSpinner />
              </div>
            ) : users.length === 0 ? (
              <p className="text-xs text-center text-slate-400 py-6">No users found</p>
            ) : (
              users.map((u) => {
                const isSelected = selectedUsers.includes(u._id);
                return (
                  <div
                    key={u._id}
                    onClick={() => toggleUser(u._id)}
                    className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition ${
                      isSelected
                        ? 'bg-primary-50 dark:bg-navy-800 border border-primary-200 dark:border-primary-800'
                        : 'hover:bg-slate-50 dark:hover:bg-navy-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar src={u.profilePicture} name={u.name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {u.name}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          @{u.username}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-lg border flex items-center justify-center transition ${
                        isSelected
                          ? 'bg-primary-600 border-primary-600 text-white'
                          : 'border-slate-300 dark:border-navy-700'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Submit */}
          <div className="p-4 border-t border-slate-100 dark:border-navy-800">
            <button
              type="submit"
              disabled={submitting || selectedUsers.length < 1 || !groupName.trim()}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 active:scale-[0.99] transition disabled:opacity-50 shadow-md shadow-primary-500/20"
            >
              {submitting ? 'Creating Group...' : `Create Group (${selectedUsers.length} selected)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

