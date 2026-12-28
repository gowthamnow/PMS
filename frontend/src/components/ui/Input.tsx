import React, { InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, leftIcon, rightIcon, id, disabled, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-medium text-text-secondary select-none tracking-[-0.005em]"
          >
            {label}
            {props.required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}
        <div className="relative flex items-center group">
          {leftIcon && (
            <div className="absolute left-3 pointer-events-none text-text-muted group-focus-within:text-copper-600 transition-colors flex items-center justify-center">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            className={cn(
              'w-full h-9.5 bg-surface border rounded-lg text-[13px] text-text-primary placeholder:text-text-muted/80 px-3 transition-all duration-150',
              'shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.28)]',
              'hover:border-border-strong',
              'focus:outline-none focus:ring-2 focus:ring-copper-500/25 focus:border-copper-600',
              'disabled:bg-surface-subtle disabled:text-text-muted disabled:cursor-not-allowed disabled:hover:border-border',
              error
                ? 'border-red-500 hover:border-red-500 focus:ring-red-500/25 focus:border-red-500'
                : 'border-border',
              leftIcon && 'pl-9',
              rightIcon && 'pr-9',
              className
            )}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3 pointer-events-none text-text-muted flex items-center justify-center">
              {rightIcon}
            </div>
          )}
        </div>
        {error ? (
          <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
        ) : hint ? (
          <p className="text-[11px] text-text-muted">{hint}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
