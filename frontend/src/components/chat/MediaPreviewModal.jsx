import React from 'react';
import { useChat } from '../../context/ChatContext';
import { X, Download } from 'lucide-react';

export const MediaPreviewModal = () => {
  const { mediaPreview, setMediaPreview } = useChat();

  if (!mediaPreview) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
        <a
          href={mediaPreview.url}
          download={mediaPreview.name || 'download'}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur transition"
          title="Download Media"
        >
          <Download className="w-5 h-5" />
        </a>
        <button
          onClick={() => setMediaPreview(null)}
          className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur transition"
          title="Close Preview"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="max-w-4xl max-h-[90vh] flex flex-col items-center">
        <img
          src={mediaPreview.url}
          alt={mediaPreview.name || 'Preview'}
          className="max-h-[80vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl"
        />
        {mediaPreview.name && (
          <p className="text-white/80 text-xs mt-3 font-medium truncate max-w-md">
            {mediaPreview.name}
          </p>
        )}
      </div>
    </div>
  );
};

