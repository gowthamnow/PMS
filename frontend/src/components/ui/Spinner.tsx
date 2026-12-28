import React from 'react';
import { cn } from '../../lib/utils';

export interface SpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  color?: 'copper' | 'white' | 'slate';
}

export const Spinner: React.FC<SpinnerProps> = ({
  size = 'md',
  className,
  color = 'copper',
}) => {
  const sizeClasses = {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  };

  const trackColorClasses = {
    copper: 'stroke-copper-600/20',
    white: 'stroke-white/25',
    slate: 'stroke-slate-400/25',
  };

  const arcColorClasses = {
    copper: 'stroke-copper-600',
    white: 'stroke-white',
    slate: 'stroke-slate-400',
  };

  return (
    <svg
      role="status"
      aria-label="Loading"
      viewBox="0 0 24 24"
      fill="none"
      className={cn('animate-spin inline-block shrink-0', sizeClasses[size], className)}
    >
      <circle
        cx="12"
        cy="12"
        r="9.5"
        strokeWidth="2.4"
        className={trackColorClasses[color]}
      />
      <path
        d="M12 2.5a9.5 9.5 0 0 1 9.5 9.5"
        strokeWidth="2.4"
        strokeLinecap="round"
        className={arcColorClasses[color]}
      />
    </svg>
  );
};
