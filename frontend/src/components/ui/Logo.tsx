import React from 'react';
import { cn } from '../../lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showText = true,
  className,
}) => {
  const iconSizes = {
    sm: 'w-7 h-7 rounded-lg',
    md: 'w-9 h-9 rounded-lg',
    lg: 'w-11 h-11 rounded-xl',
  };

  const titleSizes = {
    sm: 'text-[13px]',
    md: 'text-sm',
    lg: 'text-lg',
  };

  const subSizes = {
    sm: 'text-[9px]',
    md: 'text-[10px]',
    lg: 'text-[11px]',
  };

  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      {/* Minimal Geometric Engineering Mark */}
      <div
        className={cn(
          'relative flex items-center justify-center shrink-0 bg-slate-900 dark:bg-copper-600 text-white shadow-subtle border border-slate-800 dark:border-transparent',
          iconSizes[size]
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className="w-[62%] h-[62%]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <circle cx="12" cy="12" r="2.2" className="fill-copper-500 stroke-copper-500 dark:fill-white dark:stroke-white" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
        </svg>
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className="flex flex-col min-w-0 leading-none">
          <span
            className={cn(
              'font-semibold tracking-tight text-text-primary whitespace-nowrap',
              titleSizes[size]
            )}
          >
            Engineering <span className="text-copper-600">PMS</span>
          </span>
          <span
            className={cn(
              'font-mono tracking-[0.14em] uppercase text-text-muted mt-1 whitespace-nowrap',
              subSizes[size]
            )}
          >
            HW &middot; PCB &middot; FW
          </span>
        </div>
      )}
    </div>
  );
};

export default Logo;
