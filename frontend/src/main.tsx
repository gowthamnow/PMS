import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './lib/auth';
import { App } from './App';
import './styles/globals.css';

export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentKey =
  | 'copper'
  | 'emerald'
  | 'blue'
  | 'violet'
  | 'rose'
  | 'cyan'
  | 'slate'
  | 'gold';
export type DensityMode = 'compact' | 'comfortable' | 'spacious';
export type CardStyleMode = '3d' | 'flat' | 'glass';
export type FontScaleMode = 'sm' | 'md' | 'lg';
export type RadiusMode = 'sharp' | 'rounded' | 'pill';

export const PREFERENCE_KEYS = {
  themeMode: 'pms_theme_mode',
  accentColor: 'pms_accent_color',
  density: 'pms_density',
  cardStyle: 'pms_card_style',
  fontScale: 'pms_font_scale',
  reducedMotion: 'pms_reduced_motion',
  radius: 'pms_radius',
} as const;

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
  glow: string;
  darkGlow: string;
}

export const ACCENT_COLOR_MAP: Record<AccentKey, AccentPreset> = {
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
    glow: 'rgba(217, 119, 6, 0.20)',
    darkGlow: 'rgba(217, 119, 6, 0.32)',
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
    glow: 'rgba(5, 150, 105, 0.20)',
    darkGlow: 'rgba(5, 150, 105, 0.32)',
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
    glow: 'rgba(37, 99, 235, 0.20)',
    darkGlow: 'rgba(37, 99, 235, 0.32)',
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
    glow: 'rgba(124, 58, 237, 0.20)',
    darkGlow: 'rgba(124, 58, 237, 0.34)',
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
    glow: 'rgba(225, 29, 72, 0.20)',
    darkGlow: 'rgba(225, 29, 72, 0.32)',
  },
  cyan: {
    base: '#0891B2',
    hover: '#0E7490',
    light: '#ECFEFF',
    lightStrong: '#CFFAFE',
    text: '#155E75',
    darkLight: 'rgba(8, 145, 178, 0.16)',
    darkLightStrong: 'rgba(8, 145, 178, 0.26)',
    darkText: '#67E8F9',
    ring: 'rgba(8, 145, 178, 0.25)',
    glow: 'rgba(8, 145, 178, 0.20)',
    darkGlow: 'rgba(8, 145, 178, 0.32)',
  },
  slate: {
    base: '#475569',
    hover: '#334155',
    light: '#F1F5F9',
    lightStrong: '#E2E8F0',
    text: '#1E293B',
    darkLight: 'rgba(148, 163, 184, 0.16)',
    darkLightStrong: 'rgba(148, 163, 184, 0.26)',
    darkText: '#CBD5E1',
    ring: 'rgba(100, 116, 139, 0.28)',
    glow: 'rgba(71, 85, 105, 0.18)',
    darkGlow: 'rgba(148, 163, 184, 0.24)',
  },
  gold: {
    base: '#CA8A04',
    hover: '#A16207',
    light: '#FEFCE8',
    lightStrong: '#FEF08A',
    text: '#854D0E',
    darkLight: 'rgba(202, 138, 4, 0.16)',
    darkLightStrong: 'rgba(202, 138, 4, 0.26)',
    darkText: '#FDE047',
    ring: 'rgba(202, 138, 4, 0.28)',
    glow: 'rgba(202, 138, 4, 0.20)',
    darkGlow: 'rgba(202, 138, 4, 0.32)',
  },
};

export interface PreferencesOverrides {
  themeMode?: ThemeMode;
  accentColor?: string;
  density?: DensityMode;
  cardStyle?: CardStyleMode;
  fontScale?: FontScaleMode;
  reducedMotion?: boolean;
  radius?: RadiusMode;
}

const VALID_THEME_MODES: readonly ThemeMode[] = ['light', 'dark', 'system'];
const VALID_DENSITIES: readonly DensityMode[] = ['compact', 'comfortable', 'spacious'];
const VALID_CARD_STYLES: readonly CardStyleMode[] = ['3d', 'flat', 'glass'];
const VALID_FONT_SCALES: readonly FontScaleMode[] = ['sm', 'md', 'lg'];
const VALID_RADII: readonly RadiusMode[] = ['sharp', 'rounded', 'pill'];

let systemThemeListenerAttached = false;

const getSystemPrefersDark = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-color-scheme: dark)').matches;

const handleSystemThemeChange = () => {
  const storedMode = localStorage.getItem(PREFERENCE_KEYS.themeMode);
  if (storedMode === 'system') {
    applyAllPreferences();
  }
};

const ensureSystemThemeListener = () => {
  if (
    systemThemeListenerAttached ||
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return;
  }
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', handleSystemThemeChange);
  } else if (typeof mq.addListener === 'function') {
    mq.addListener(handleSystemThemeChange);
  }
  systemThemeListenerAttached = true;
};

export const applyAllPreferences = (overrides?: PreferencesOverrides) => {
  if (typeof document === 'undefined') return;

  const html = document.documentElement;
  const root = html.style;

  // 1. Theme mode ('light' | 'dark' | 'system')
  const rawMode =
    overrides?.themeMode ?? localStorage.getItem(PREFERENCE_KEYS.themeMode) ?? 'light';
  const themeMode: ThemeMode = VALID_THEME_MODES.includes(rawMode as ThemeMode)
    ? (rawMode as ThemeMode)
    : 'light';

  ensureSystemThemeListener();

  const isDark = themeMode === 'dark' || (themeMode === 'system' && getSystemPrefersDark());
  html.classList.toggle('dark', isDark);
  html.dataset.themeMode = themeMode;

  // 2. Accent color (8 presets)
  const rawAccent =
    overrides?.accentColor ?? localStorage.getItem(PREFERENCE_KEYS.accentColor) ?? 'copper';
  const colors = ACCENT_COLOR_MAP[rawAccent as AccentKey] || ACCENT_COLOR_MAP.copper;

  root.setProperty('--accent-base', colors.base);
  root.setProperty('--accent-hover', colors.hover);
  root.setProperty('--accent-light', isDark ? colors.darkLight : colors.light);
  root.setProperty('--accent-light-strong', isDark ? colors.darkLightStrong : colors.lightStrong);
  root.setProperty('--accent-text', isDark ? colors.darkText : colors.text);
  root.setProperty('--accent-ring', colors.ring);
  root.setProperty('--accent-glow', isDark ? colors.darkGlow : colors.glow);

  // 3. Density ('compact' | 'comfortable' | 'spacious')
  const rawDensity =
    overrides?.density ?? localStorage.getItem(PREFERENCE_KEYS.density) ?? 'comfortable';
  const density: DensityMode = VALID_DENSITIES.includes(rawDensity as DensityMode)
    ? (rawDensity as DensityMode)
    : 'comfortable';
  html.setAttribute('data-density', density);

  // 4. Card style ('3d' | 'flat' | 'glass')
  const rawCardStyle =
    overrides?.cardStyle ?? localStorage.getItem(PREFERENCE_KEYS.cardStyle) ?? '3d';
  const cardStyle: CardStyleMode = VALID_CARD_STYLES.includes(rawCardStyle as CardStyleMode)
    ? (rawCardStyle as CardStyleMode)
    : '3d';
  html.setAttribute('data-card-style', cardStyle);

  // 5. Font scale ('sm' | 'md' | 'lg')
  const rawFontScale =
    overrides?.fontScale ?? localStorage.getItem(PREFERENCE_KEYS.fontScale) ?? 'md';
  const fontScale: FontScaleMode = VALID_FONT_SCALES.includes(rawFontScale as FontScaleMode)
    ? (rawFontScale as FontScaleMode)
    : 'md';
  html.setAttribute('data-font-scale', fontScale);

  // 6. Reduced motion ('true' | 'false')
  const reducedMotion =
    overrides?.reducedMotion ??
    localStorage.getItem(PREFERENCE_KEYS.reducedMotion) === 'true';
  if (reducedMotion) {
    html.setAttribute('data-motion', 'reduced');
  } else {
    html.removeAttribute('data-motion');
  }

  // 7. Radius ('sharp' | 'rounded' | 'pill')
  const rawRadius =
    overrides?.radius ?? localStorage.getItem(PREFERENCE_KEYS.radius) ?? 'rounded';
  const radius: RadiusMode = VALID_RADII.includes(rawRadius as RadiusMode)
    ? (rawRadius as RadiusMode)
    : 'rounded';
  html.setAttribute('data-radius', radius);
};

export const applyThemeConfig = (mode?: ThemeMode, accent?: string) => {
  const overrides: PreferencesOverrides = {};
  if (mode) overrides.themeMode = mode;
  if (accent) overrides.accentColor = accent;
  applyAllPreferences(overrides);
};

// Initialize immediately on boot
applyAllPreferences();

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
