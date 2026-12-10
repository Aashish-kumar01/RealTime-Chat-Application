import React from 'react';
import { useAuth } from './context/AuthContext';
import { useChat } from './context/ChatContext';
import { AuthPage } from './components/auth/AuthPage';
import { Sidebar } from './components/chat/Sidebar';
import { ChatArea } from './components/chat/ChatArea';
import { InfoPanel } from './components/chat/InfoPanel';
import { NewChatModal } from './components/chat/NewChatModal';
import { NewGroupModal } from './components/chat/NewGroupModal';
import { ProfileModal } from './components/chat/ProfileModal';
import { MediaPreviewModal } from './components/chat/MediaPreviewModal';
import { LoadingSpinner } from './components/common/LoadingSpinner';

export const App = () => {
  const { isAuthenticated, loading } = useAuth();
  const { activeMobileTab, isInfoPanelOpen, selectedConversation } = useChat();

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-navy-950 text-slate-800 dark:text-slate-100">
        <LoadingSpinner size="lg" />
        <p className="text-sm font-semibold mt-4 text-slate-500 animate-pulse">
          Connecting to ChatStream...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-slate-100 dark:bg-navy-950 text-slate-900 dark:text-slate-100 antialiased">
      {/* 1. Left Sidebar: visible on desktop, or on mobile when activeMobileTab is 'sidebar' */}
      <div
        className={`h-full ${
          activeMobileTab === 'sidebar' ? 'w-full flex' : 'hidden md:flex'
        }`}
      >
        <Sidebar />
      </div>

      {/* 2. Middle Chat Area: visible on desktop, or on mobile when activeMobileTab is 'chat' */}
      <div
        className={`h-full flex-1 ${
          activeMobileTab === 'chat' ? 'w-full flex' : 'hidden md:flex'
        }`}
      >
        <ChatArea />
      </div>

      {/* 3. Right Info Panel: visible on desktop if toggled on and chat selected, or on mobile if activeMobileTab is 'info' */}
      {selectedConversation && isInfoPanelOpen && (
        <div
          className={`h-full ${
            activeMobileTab === 'info' ? 'w-full flex' : 'hidden lg:flex'
          }`}
        >
          <InfoPanel />
        </div>
      )}

      {/* Modals & Overlays */}
      <NewChatModal />
      <NewGroupModal />
      <ProfileModal />
      <MediaPreviewModal />
    </div>
  );
};

export default App;

