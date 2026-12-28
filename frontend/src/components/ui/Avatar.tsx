import React from 'react';
import { cn, getInitials } from '../../lib/utils';

export interface AvatarProps {
  name?: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  status?: 'online' | 'busy' | 'offline';
}

export const Avatar: React.FC<AvatarProps> = ({
  name = 'User',
  src,
  size = 'md',
  className,
  status,
}) => {
  const sizeClasses = {
    xs: 'w-5 h-5 text-[10px]',
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-8 h-8 text-xs',
    lg: 'w-10 h-10 text-sm',
    xl: 'w-12 h-12 text-base',
  };

  const statusIndicatorClasses = {
    online: 'bg-emerald-500',
    busy: 'bg-amber-500',
    offline: 'bg-slate-400 dark:bg-slate-500',
  };

  const statusSizeClasses = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-2.5 h-2.5',
    xl: 'w-3 h-3',
  };

  const initials = getInitials(name);

  // Derive subtle background color from name hash for balanced visual variety in light and dark modes
  const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const bgColors = [
    'bg-surface-subtle text-text-secondary border-border',
    'bg-copper-50 text-copper-800 border-copper-200/60 dark:border-copper-500/30',
    'bg-blue-50 text-blue-700 border-blue-200/70 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/50',
    'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50',
    'bg-violet-50 text-violet-700 border-violet-200/70 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/50',
  ];
  const colorClass = bgColors[hash % bgColors.length];

  return (
    <div className="relative inline-flex shrink-0">
      <div
        title={name}
        className={cn(
          'rounded-full flex items-center justify-center font-semibold font-mono tracking-wider border select-none overflow-hidden uppercase',
          sizeClasses[size],
          colorClass,
          className
        )}
      >
        {src ? (
          <img src={src} alt={name} className="w-full h-full object-cover" />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      {status && (
        <span
          className={cn(
            'absolute bottom-0 right-0 rounded-full ring-2 ring-surface',
            statusSizeClasses[size],
            statusIndicatorClasses[status]
          )}
          aria-hidden="true"
        />
      )}
    </div>
  );
};
