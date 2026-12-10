import React from 'react';

export const Avatar = ({
  src,
  name = 'User',
  size = 'md',
  isOnline = false,
  showOnline = false,
  className = ''
}) => {
  const sizeClasses = {
    xs: 'w-7 h-7 text-xs',
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-base',
    xl: 'w-20 h-20 text-xl'
  };

  const badgeSizeClasses = {
    xs: 'w-2 h-2',
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-3.5 h-3.5',
    xl: 'w-5 h-5'
  };

  // Get initials if no image
  const getInitials = (n) => {
    if (!n) return 'U';
    const parts = n.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return n.slice(0, 2).toUpperCase();
  };

  const avatarUrl =
    src ||
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
      name
    )}&backgroundColor=4f46e5&textColor=ffffff`;

  return (
    <div className={`relative inline-block shrink-0 ${sizeClasses[size]} ${className}`}>
      <img
        src={avatarUrl}
        alt={name}
        className="w-full h-full rounded-full object-cover ring-2 ring-white dark:ring-navy-900 shadow-sm"
        onError={(e) => {
          // Fallback to SVG initials if image fails
          e.target.onerror = null;
          e.target.src = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
            name
          )}&backgroundColor=6366f1&textColor=ffffff`;
        }}
      />
      {showOnline && (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-2 border-white dark:border-navy-900 ${
            badgeSizeClasses[size]
          } ${isOnline ? 'bg-emerald-500' : 'bg-gray-400'}`}
          title={isOnline ? 'Online' : 'Offline'}
        />
      )}
    </div>
  );
};

