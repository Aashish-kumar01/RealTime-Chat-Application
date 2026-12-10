import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useTheme } from '../../context/ThemeContext';
import { useSocket } from '../../context/SocketContext';
import { ConversationItem } from './ConversationItem';
import { Avatar } from '../common/Avatar';
import { LoadingSpinner } from '../common/LoadingSpinner';
import {
  MessageSquare,
  MessageSquarePlus,
  Users,
  Search,
  X,
  Sun,
  Moon,
  LogOut,
  Settings,
  Circle
} from 'lucide-react';

export const Sidebar = () => {
  const { user, logout } = useAuth();
  const {
    conversations,
    selectedConversation,
    selectConversation,
    loadingConversations,
    setIsNewChatOpen,
    setIsNewGroupOpen,
    setIsProfileOpen
  } = useChat();
  const { theme, toggleTheme } = useTheme();
  const { isConnected } = useSocket();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'direct' | 'group'

  // Filter conversations
  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      // Tab filter
      if (activeTab === 'direct' && c.isGroup) return false;
      if (activeTab === 'group' && !c.isGroup) return false;

      // Search query filter
      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      if (c.isGroup) {
        return c.groupName?.toLowerCase().includes(q);
      } else {
        const otherParticipant = c.participants?.find(
          (p) => (p._id || p)?.toString() !== user?._id?.toString()
        );
        return (
          otherParticipant?.name?.toLowerCase().includes(q) ||
          otherParticipant?.username?.toLowerCase().includes(q)
        );
      }
    });
  }, [conversations, activeTab, searchQuery, user?._id]);

  return (
    <div className="w-full md:w-80 lg:w-96 h-full bg-white dark:bg-navy-900 border-r border-slate-200 dark:border-navy-800 flex flex-col shrink-0">
      {/* Top Brand Bar */}
      <div className="h-16 px-4 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-primary-600 rounded-xl text-white shadow-md shadow-primary-500/20">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <span>ChatStream</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
                title={isConnected ? 'Socket Connected' : 'Connecting to Socket...'}
              />
            </h1>
          </div>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsNewChatOpen(true)}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-navy-800 transition"
            title="New Direct Message"
          >
            <MessageSquarePlus className="w-5 h-5" />
          </button>

          <button
            onClick={() => setIsNewGroupOpen(true)}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-navy-800 transition"
            title="Create Group Chat"
          >
            <Users className="w-5 h-5" />
          </button>

          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition"
            title="Toggle Dark / Light Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-100 dark:bg-navy-800 border-none text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex px-3 gap-1 mb-2">
        <button
          onClick={() => setActiveTab('all')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
            activeTab === 'all'
              ? 'bg-slate-200 dark:bg-navy-800 text-primary-600 dark:text-primary-400'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800/50'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setActiveTab('direct')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
            activeTab === 'direct'
              ? 'bg-slate-200 dark:bg-navy-800 text-primary-600 dark:text-primary-400'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800/50'
          }`}
        >
          Direct
        </button>
        <button
          onClick={() => setActiveTab('group')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
            activeTab === 'group'
              ? 'bg-slate-200 dark:bg-navy-800 text-primary-600 dark:text-primary-400'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800/50'
          }`}
        >
          Groups
        </button>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        {loadingConversations ? (
          <div className="p-8 flex justify-center">
            <LoadingSpinner />
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            <p>No conversations found.</p>
            <button
              onClick={() => setIsNewChatOpen(true)}
              className="mt-3 text-primary-600 dark:text-primary-400 font-semibold hover:underline"
            >
              Start a new conversation
            </button>
          </div>
        ) : (
          filteredConversations.map((conv) => (
            <ConversationItem
              key={conv._id}
              conversation={conv}
              isSelected={selectedConversation?._id === conv._id}
              onClick={() => selectConversation(conv)}
            />
          ))
        )}
      </div>

      {/* Bottom Current User Bar */}
      <div className="p-3 border-t border-slate-200 dark:border-navy-800 flex items-center justify-between bg-slate-50/50 dark:bg-navy-950/50">
        <div
          onClick={() => setIsProfileOpen(true)}
          className="flex items-center gap-2.5 cursor-pointer hover:opacity-80 transition min-w-0"
        >
          <Avatar
            src={user?.profilePicture}
            name={user?.name}
            size="sm"
            showOnline
            isOnline={true}
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
              {user?.name}
            </p>
            <p className="text-[10px] text-slate-400 truncate">
              @{user?.username}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsProfileOpen(true)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-navy-800"
            title="Edit Profile"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            onClick={logout}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

