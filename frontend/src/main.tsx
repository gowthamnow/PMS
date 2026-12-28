import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './lib/auth';
import { App } from './App';
import './styles/globals.css';

interface AccentPreset {
  base: string;
  hover: string;
  light: string;
  lightStrong: string;
  text: string;
  darkLight: string;
  darkLightStrong: string;
  darkText: string;
  ring: string;
}

export const ACCENT_COLOR_MAP: Record<string, AccentPreset> = {
  copper: {
    base: '#D97706',
    hover: '#B45309',
    light: '#FFFBEB',
    lightStrong: '#FEF3C7',
    text: '#92400E',
    darkLight: 'rgba(217, 119, 6, 0.15)',
    darkLightStrong: 'rgba(217, 119, 6, 0.25)',
    darkText: '#FCD34D',
    ring: 'rgba(217, 119, 6, 0.25)',
  },
  emerald: {
    base: '#059669',
    hover: '#047857',
    light: '#ECFDF5',
    lightStrong: '#D1FAE5',
    text: '#065F46',
    darkLight: 'rgba(5, 150, 105, 0.15)',
    darkLightStrong: 'rgba(5, 150, 105, 0.25)',
    darkText: '#6EE7B7',
    ring: 'rgba(5, 150, 105, 0.25)',
  },
  blue: {
    base: '#2563EB',
    hover: '#1D4ED8',
    light: '#EFF6FF',
    lightStrong: '#DBEAFE',
    text: '#1E40AF',
    darkLight: 'rgba(37, 99, 235, 0.15)',
    darkLightStrong: 'rgba(37, 99, 235, 0.25)',
    darkText: '#93C5FD',
    ring: 'rgba(37, 99, 235, 0.25)',
  },
  violet: {
    base: '#7C3AED',
    hover: '#6D28D9',
    light: '#F5F3FF',
    lightStrong: '#EDE9FE',
    text: '#5B21B6',
    darkLight: 'rgba(124, 58, 237, 0.15)',
    darkLightStrong: 'rgba(124, 58, 237, 0.25)',
    darkText: '#C4B5FD',
    ring: 'rgba(124, 58, 237, 0.25)',
  },
  rose: {
    base: '#E11D48',
    hover: '#BE123C',
    light: '#FFF1F2',
    lightStrong: '#FFE4E6',
    text: '#9F1239',
    darkLight: 'rgba(225, 29, 72, 0.15)',
    darkLightStrong: 'rgba(225, 29, 72, 0.25)',
    darkText: '#FDA4AF',
    ring: 'rgba(225, 29, 72, 0.25)',
  },
};

export const applyThemeConfig = (mode?: 'light' | 'dark', accent?: string) => {
  const currentMode = mode || (localStorage.getItem('pms_theme_mode') as 'light' | 'dark') || 'light';
  const isDark = currentMode === 'dark';
  if (isDark) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }

  const currentAccent = accent || localStorage.getItem('pms_accent_color') || 'copper';
  const colors = ACCENT_COLOR_MAP[currentAccent] || ACCENT_COLOR_MAP.copper;

  const root = document.documentElement.style;
  root.setProperty('--accent-base', colors.base);
  root.setProperty('--accent-hover', colors.hover);
  root.setProperty('--accent-light', isDark ? colors.darkLight : colors.light);
  root.setProperty('--accent-light-strong', isDark ? colors.darkLightStrong : colors.lightStrong);
  root.setProperty('--accent-text', isDark ? colors.darkText : colors.text);
  root.setProperty('--accent-ring', colors.ring);
};

// Initialize immediately on boot
applyThemeConfig();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <App />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                background: 'rgb(var(--bg-surface))',
                color: 'rgb(var(--text-primary))',
                border: '1px solid rgb(var(--border-default))',
                borderRadius: '0.5rem',
                fontSize: '12px',
                fontWeight: 500,
                boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.15)',
              },
              success: {
                iconTheme: {
                  primary: '#10B981',
                  secondary: '#FFFFFF',
                },
              },
              error: {
                iconTheme: {
                  primary: '#EF4444',
                  secondary: '#FFFFFF',
                },
              },
            }}
          />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
