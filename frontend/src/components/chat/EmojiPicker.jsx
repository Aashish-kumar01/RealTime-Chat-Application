import React, { useState } from 'react';
import { Smile, Heart, ThumbsUp, Sparkles, Coffee, Cat } from 'lucide-react';

const EMOJI_CATEGORIES = [
  {
    name: 'Smileys',
    icon: Smile,
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😌', '😍', '🥰', '😘', '😋', '😜', '😎', '🤩', '🥳', '😏', '🤔', '🤫', '😴', '🤯']
  },
  {
    name: 'Gestures',
    icon: ThumbsUp,
    emojis: ['👍', '👎', '👏', '🙌', '👐', '🤝', '👊', '✊', '🤛', '🤜', '🤞', '✌️', '🤟', '🤘', '👌', '🤌', '🤏', '👈', '👉', '👆', '👇', '☝️', '✋', '🤚', '🖐️', '🖖']
  },
  {
    name: 'Hearts',
    icon: Heart,
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '🔥', '✨', '🌟', '💫', '💥']
  },
  {
    name: 'Animals',
    icon: Cat,
    emojis: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🦇', '🐺', '🦄', '🐝']
  },
  {
    name: 'Food',
    icon: Coffee,
    emojis: ['☕', '🍵', '🧃', '🥤', '🍺', '🍻', '🥂', '🍷', '🍕', '🍔', '🍟', '🌭', '🍿', '🥪', '🌮', '🌯', '🍜', '🍣', '🍱', '🍩', '🍪', '🎂', '🍰', '🧁', '🍫', '🍬']
  }
];

export const EmojiPicker = ({ onSelect, onClose }) => {
  const [activeCategory, setActiveCategory] = useState(0);

  return (
    <div className="absolute bottom-14 left-2 z-50 w-72 sm:w-80 bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl shadow-2xl overflow-hidden p-3 animate-in fade-in zoom-in-95 duration-150">
      {/* Category selector */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-navy-800 pb-2 mb-2">
        <div className="flex gap-1">
          {EMOJI_CATEGORIES.map((cat, idx) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => setActiveCategory(idx)}
                className={`p-1.5 rounded-lg text-xs transition ${
                  activeCategory === idx
                    ? 'bg-primary-50 dark:bg-navy-800 text-primary-600 dark:text-primary-400 font-semibold'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                }`}
                title={cat.name}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-medium text-slate-400">
          {EMOJI_CATEGORIES[activeCategory].name}
        </span>
      </div>

      {/* Emoji Grid */}
      <div className="grid grid-cols-7 sm:grid-cols-8 gap-1.5 max-h-48 overflow-y-auto pr-1">
        {EMOJI_CATEGORIES[activeCategory].emojis.map((emoji, index) => (
          <button
            key={index}
            type="button"
            onClick={() => onSelect(emoji)}
            className="w-8 h-8 flex items-center justify-center text-xl rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 transition active:scale-125"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
};

