import React from 'react';
import { cn } from '../../lib/utils';

export interface AppBootLoaderProps {
  caption?: string;
  className?: string;
}

/**
 * Full-screen branded loader matching the pre-React HTML boot splash
 * seamlessly so there is zero visual jump during session/chunk initialization.
 */
export const AppBootLoader: React.FC<AppBootLoaderProps> = ({
  caption,
  className,
}) => {
  return (
    <div
      role="status"
      aria-label={caption || 'Loading Engineering PMS'}
      className={cn(
        'min-h-screen w-full bg-background text-text-primary flex flex-col items-center justify-center gap-5 relative overflow-hidden select-none',
        className
      )}
    >
      {/* Ambient Radial Glow */}
      <div
        className="pointer-events-none absolute w-[460px] h-[460px] rounded-full blur-[70px] opacity-60 dark:opacity-75"
        style={{
          background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Geometric Engineering Mark */}
      <div
        className={cn(
          'relative w-[52px] h-[52px] rounded-[14px] flex items-center justify-center text-white overflow-hidden',
          'bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 border border-slate-700/80 shadow-[0_12px_32px_-6px_rgba(15,23,42,0.28),inset_0_1px_0_rgba(255,255,255,0.14)]',
          'dark:from-copper-500 dark:via-copper-600 dark:to-slate-950 dark:border-white/20 dark:shadow-[0_12px_36px_-6px_var(--accent-glow),inset_0_1px_0_rgba(255,255,255,0.28)]'
        )}
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.06] to-white/[0.16]" />
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="relative z-10"
        >
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <circle
            cx="12"
            cy="12"
            r="2.2"
            className="fill-copper-500 stroke-copper-500 dark:fill-white dark:stroke-white"
          />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
        </svg>
      </div>

      {/* Wordmark */}
      <div className="relative text-center leading-none">
        <div className="text-[16px] font-semibold tracking-tight text-text-primary">
          Engineering <span className="text-copper-600 font-bold">PMS</span>
        </div>
        <div className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.18em] text-text-muted">
          HW &middot; PCB &middot; FW
        </div>
      </div>

      {/* Precision Indeterminate Progress Rail */}
      <div className="relative w-[148px] h-[2px] rounded-full bg-slate-400/25 overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 w-[44%] rounded-full"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, var(--accent-base) 50%, transparent 100%)',
            animation: 'pms-boot-slide 1.15s cubic-bezier(0.4, 0, 0.2, 1) infinite',
          }}
        />
      </div>

      {caption && (
        <p className="relative text-[11px] font-mono text-text-muted tracking-wide animate-fade-in">
          {caption}
        </p>
      )}
    </div>
  );
};

const ShimmerBlock: React.FC<{ className?: string }> = ({ className }) => (
  <div
    className={cn(
      'rounded-md bg-gradient-to-r from-surface-subtle via-surface-hover to-surface-subtle bg-[length:200%_100%] animate-shimmer',
      className
    )}
  />
);

/**
 * In-shell shimmer skeleton shown while lazy route chunks load inside AppLayout.
 * Keeps Sidebar & TopNav pinned so navigation feels instant.
 */
export const WorkspaceSkeleton: React.FC = () => {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="flex flex-col gap-6 animate-fade-in"
    >
      {/* Header / Hero Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2">
        <div className="flex flex-col gap-2">
          <ShimmerBlock className="h-7 w-52 rounded-lg" />
          <ShimmerBlock className="h-3.5 w-72 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <ShimmerBlock className="h-9 w-24 rounded-lg" />
          <ShimmerBlock className="h-9 w-32 rounded-lg" />
        </div>
      </div>

      {/* 4 KPI Stat Card Skeletons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-surface border border-border rounded-xl p-5 shadow-subtle flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <ShimmerBlock className="h-3 w-24" />
              <ShimmerBlock className="h-8 w-8 rounded-lg" />
            </div>
            <ShimmerBlock className="h-7 w-16 rounded-md" />
            <ShimmerBlock className="h-2 w-full rounded-full" />
          </div>
        ))}
      </div>

      {/* 2-Column Content Card Skeletons */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-surface border border-border rounded-xl p-5 shadow-subtle flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <ShimmerBlock className="h-4 w-40" />
            <ShimmerBlock className="h-6 w-20 rounded-full" />
          </div>
          <div className="flex flex-col gap-3 pt-1">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-3 py-1">
                <ShimmerBlock className="h-8 w-8 rounded-lg shrink-0" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <ShimmerBlock className="h-3.5 w-3/4" />
                  <ShimmerBlock className="h-2.5 w-1/2" />
                </div>
                <ShimmerBlock className="h-5 w-16 rounded-full shrink-0" />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-5 shadow-subtle flex flex-col gap-4">
          <ShimmerBlock className="h-4 w-32" />
          <div className="flex items-center justify-center py-6">
            <ShimmerBlock className="h-36 w-36 rounded-full" />
          </div>
          <div className="flex flex-col gap-2">
            <ShimmerBlock className="h-3 w-full" />
            <ShimmerBlock className="h-3 w-5/6" />
            <ShimmerBlock className="h-3 w-2/3" />
          </div>
        </div>
      </div>
    </div>
  );
};
