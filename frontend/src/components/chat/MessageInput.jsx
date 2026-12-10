import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { useToast } from '../../context/ToastContext';
import { EmojiPicker } from './EmojiPicker';
import { Paperclip, Smile, Send, X, FileText, Image as ImageIcon } from 'lucide-react';

export const MessageInput = () => {
  const { sendMessage, setTyping } = useChat();
  const { addToast } = useToast();

  const [text, setText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Handle typing debounce
  const handleInputChange = (e) => {
    setText(e.target.value);

    // Notify typing
    setTyping(true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setTyping(false);
    }, 2000);
  };

  // Select file handler
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      addToast('File size must not exceed 10MB', 'error');
      return;
    }

    setSelectedFile(file);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setFilePreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setFilePreview(null);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleEmojiSelect = (emoji) => {
    setText((prev) => prev + emoji);
    setIsEmojiOpen(false);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if ((!text.trim() && !selectedFile) || isSending) return;

    setIsSending(true);
    setTyping(false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    try {
      await sendMessage({
        content: text.trim(),
        file: selectedFile,
        messageType: selectedFile
          ? selectedFile.type.startsWith('image/')
            ? 'image'
            : 'file'
          : 'text'
      });

      // Reset input state
      setText('');
      removeFile();
    } catch (err) {
      console.error('Failed to send:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="p-3 bg-white dark:bg-navy-900 border-t border-slate-200 dark:border-navy-800 relative">
      {/* Emoji Picker Popup */}
      {isEmojiOpen && (
        <EmojiPicker
          onSelect={handleEmojiSelect}
          onClose={() => setIsEmojiOpen(false)}
        />
      )}

      {/* File Preview Chip */}
      {selectedFile && (
        <div className="flex items-center gap-3 p-2 mb-2 bg-slate-100 dark:bg-navy-800 rounded-xl max-w-sm border border-slate-200 dark:border-navy-700">
          {filePreview ? (
            <img src={filePreview} alt="preview" className="w-10 h-10 object-cover rounded-lg" />
          ) : (
            <div className="w-10 h-10 flex items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-950 text-primary-600 dark:text-primary-400">
              <FileText className="w-5 h-5" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate text-slate-800 dark:text-slate-100">
              {selectedFile.name}
            </p>
            <span className="text-[10px] text-slate-400">
              {(selectedFile.size / 1024).toFixed(0)} KB
            </span>
          </div>
          <button
            type="button"
            onClick={removeFile}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-navy-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Input Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelect}
          className="hidden"
          accept="image/*,.pdf,.doc,.docx,.txt"
        />

        {/* Attachment Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-2.5 rounded-xl text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-navy-800 transition"
          title="Attach file or image"
        >
          <Paperclip className="w-5 h-5" />
        </button>

        {/* Emoji Button */}
        <button
          type="button"
          onClick={() => setIsEmojiOpen((prev) => !prev)}
          className={`p-2.5 rounded-xl transition ${
            isEmojiOpen
              ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-navy-800'
              : 'text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-navy-800'
          }`}
          title="Insert emoji"
        >
          <Smile className="w-5 h-5" />
        </button>

        {/* Text Area / Input */}
        <input
          type="text"
          value={text}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
        />

        {/* Send Button */}
        <button
          type="submit"
          disabled={(!text.trim() && !selectedFile) || isSending}
          className="p-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 active:scale-95 text-white transition disabled:opacity-40 disabled:hover:bg-primary-600 shadow-sm shadow-primary-500/20"
          title="Send message"
        >
          {isSending ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </button>
      </form>
    </div>
  );
};

