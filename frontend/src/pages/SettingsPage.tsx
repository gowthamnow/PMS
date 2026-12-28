import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import {
  User,
  Key,
  Palette,
  Check,
  Sun,
  Moon,
  Monitor,
  Bell,
  Upload,
  Cpu,
  LayoutGrid,
  Sunset,
  Send,
  CheckCircle2,
  Search,
  X,
  ShieldCheck,
  Shield,
  SlidersHorizontal,
  Plug,
  Database,
  RotateCcw,
  LogOut,
  Eye,
  EyeOff,
  Copy,
  Download,
  FileUp,
  RefreshCw,
  Trash2,
  Keyboard,
  Volume2,
  Clock,
  Globe,
  HardDrive,
  ExternalLink,
  Layers,
  Sparkles,
  Mail,
  Laptop,
  MapPin,
  Briefcase,
  Building2,
  ArrowRight,
  Lock,
  Cloud,
  CloudUpload,
  CloudDownload,
  CloudOff,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { applyAllPreferences, applyThemeConfig } from '../main';

/* -------------------------------------------------------------------------- */
/*                                   Schemas                                  */
/* -------------------------------------------------------------------------- */

const profileSchema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
});

const passwordSchema = z
  .object({
    old_password: z.string().min(1, 'Current password is required'),
    new_password: z.string().min(8, 'New password must be at least 8 characters'),
    confirm_password: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords don't match",
    path: ['confirm_password'],
  });

type ProfileFormData = z.infer<typeof profileSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;

/* -------------------------------------------------------------------------- */
/*                              Types & Constants                             */
/* -------------------------------------------------------------------------- */

type ThemeMode = 'light' | 'dark' | 'system';
type CardStyle = '3d' | 'flat' | 'glass';
type Density = 'compact' | 'comfortable' | 'spacious';
type FontScale = 'sm' | 'md' | 'lg';
type RadiusStyle = 'sharp' | 'rounded' | 'pill';
type ViewMode = 'grid' | 'table';
type WeekStart = 'monday' | 'sunday';
type TimeFormat = '12h' | '24h';
type DateFormat = 'MMM d, yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd';

interface AccentOption {
  id: string;
  name: string;
  hex: string;
}

const ACCENT_COLORS: AccentOption[] = [
  { id: 'copper', name: 'Amber Copper', hex: '#D97706' },
  { id: 'emerald', name: 'Emerald PCB', hex: '#059669' },
  { id: 'blue', name: 'Firmware Blue', hex: '#2563EB' },
  { id: 'violet', name: 'Digital Violet', hex: '#7C3AED' },
  { id: 'rose', name: 'Telemetry Rose', hex: '#E11D48' },
  { id: 'cyan', name: 'Cyber Cyan', hex: '#0891B2' },
  { id: 'slate', name: 'Graphite Slate', hex: '#475569' },
  { id: 'gold', name: 'Solar Gold', hex: '#CA8A04' },
];

const TIMEZONES = [
  'UTC',
  'Asia/Kolkata',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

const SESSION_TIMEOUTS = [
  { id: '15m', label: '15 minutes' },
  { id: '30m', label: '30 minutes' },
  { id: '1h', label: '1 hour' },
  { id: '4h', label: '4 hours' },
  { id: '24h', label: '24 hours' },
];

const LANDING_PAGES = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/projects', label: 'Projects' },
  { path: '/tasks', label: 'My Tasks' },
  { path: '/timesheet', label: 'Timesheet' },
  { path: '/reports', label: 'Reports' },
];

const SHORTCUTS = [
  { keys: ['Cmd / Ctrl', 'K'], label: 'Quick search & command palette' },
  { keys: ['Esc'], label: 'Close modal, drawer, or palette' },
  { keys: ['Cmd / Ctrl', 'B'], label: 'Toggle navigation sidebar' },
  { keys: ['G', 'D'], label: 'Jump to Dashboard' },
  { keys: ['G', 'P'], label: 'Jump to Projects' },
  { keys: ['G', 'T'], label: 'Jump to My Tasks' },
];

interface ExtendedProfile {
  jobTitle: string;
  department: string;
  bio: string;
  timezone: string;
  location: string;
}

const DEFAULT_EXT_PROFILE: ExtendedProfile = {
  jobTitle: '',
  department: '',
  bio: '',
  timezone: 'UTC',
  location: '',
};

interface NotificationPrefs {
  emailDigest: boolean;
  taskAssigned: boolean;
  mentions: boolean;
  statusChanges: boolean;
  overdueEscalations: boolean;
  vaultUploads: boolean;
  systemAlerts: boolean;
  soundAlerts: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

const DEFAULT_NOTIF_PREFS: NotificationPrefs = {
  emailDigest: true,
  taskAssigned: true,
  mentions: true,
  statusChanges: true,
  overdueEscalations: true,
  vaultUploads: false,
  systemAlerts: true,
  soundAlerts: false,
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
};

interface WorkflowPrefs {
  landingPage: string;
  tasksView: ViewMode;
  projectsView: ViewMode;
  weekStartsOn: WeekStart;
  dailyHours: number;
  timeFormat: TimeFormat;
  dateFormat: DateFormat;
}

const DEFAULT_WORKFLOW_PREFS: WorkflowPrefs = {
  landingPage: '/dashboard',
  tasksView: 'grid',
  projectsView: 'grid',
  weekStartsOn: 'monday',
  dailyHours: 8,
  timeFormat: '12h',
  dateFormat: 'MMM d, yyyy',
};

interface NavCategory {
  id: string;
  group: 'Workspace' | 'Account' | 'System';
  label: string;
  description: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
  keywords: string[];
}

const NAV_CATEGORIES: NavCategory[] = [
  {
    id: 'appearance',
    group: 'Workspace',
    label: 'Appearance',
    description: 'Themes, colors, density & motion',
    icon: <Palette className="w-4 h-4" />,
    keywords: [
      'theme',
      'dark',
      'light',
      'system',
      'accent',
      'color',
      'card',
      'glass',
      'flat',
      'elevated',
      '3d',
      'density',
      'compact',
      'spacious',
      'font',
      'scale',
      'text',
      'corner',
      'radius',
      'sharp',
      'rounded',
      'pill',
      'motion',
      'animation',
      'reset',
    ],
  },
  {
    id: 'workflow',
    group: 'Workspace',
    label: 'Workflow & Defaults',
    description: 'Views, formats & shortcuts',
    icon: <SlidersHorizontal className="w-4 h-4" />,
    keywords: [
      'landing',
      'default',
      'dashboard',
      'tasks',
      'projects',
      'view',
      'grid',
      'table',
      'week',
      'hours',
      'target',
      'time',
      'date',
      'format',
      'keyboard',
      'shortcuts',
    ],
  },
  {
    id: 'notifications',
    group: 'Workspace',
    label: 'Notifications',
    description: 'Alerts, digest & quiet hours',
    icon: <Bell className="w-4 h-4" />,
    keywords: [
      'notification',
      'alert',
      'digest',
      'email',
      'assigned',
      'mention',
      'status',
      'overdue',
      'escalation',
      'vault',
      'sound',
      'chime',
      'quiet',
      'hours',
      'toast',
      'test',
    ],
  },
  {
    id: 'profile',
    group: 'Account',
    label: 'Profile & Identity',
    description: 'Photo, name & role metadata',
    icon: <User className="w-4 h-4" />,
    keywords: [
      'profile',
      'identity',
      'avatar',
      'photo',
      'picture',
      'name',
      'email',
      'job',
      'title',
      'department',
      'bio',
      'timezone',
      'location',
    ],
  },
  {
    id: 'security',
    group: 'Account',
    label: 'Security & Privacy',
    description: 'Password, sessions & access',
    icon: <ShieldCheck className="w-4 h-4" />,
    keywords: [
      'security',
      'privacy',
      'password',
      'strength',
      'session',
      'timeout',
      'browser',
      '2fa',
      'passkey',
      'sign out',
      'logout',
    ],
  },
  {
    id: 'integrations',
    group: 'System',
    label: 'Integrations & API',
    description: 'Connected services & config sync',
    icon: <Plug className="w-4 h-4" />,
    keywords: [
      'integration',
      'api',
      'google',
      'oauth',
      'cloudflare',
      'tunnel',
      'postgres',
      'vault',
      'backup',
      'url',
      'copy',
      'export',
      'import',
      'json',
    ],
  },
  {
    id: 'data',
    group: 'System',
    label: 'Data & Reset',
    description: 'Cache, local storage & backups',
    icon: <Database className="w-4 h-4" />,
    keywords: [
      'data',
      'reset',
      'clear',
      'cache',
      'day plan',
      'notes',
      'refresh',
      'export',
      'backup',
      'system',
    ],
  },
  {
    id: 'automation',
    group: 'System',
    label: 'Automation',
    description: 'Scheduled email broadcasts',
    icon: <Mail className="w-4 h-4" />,
    adminOnly: true,
    keywords: [
      'automation',
      'email',
      'morning',
      'kickoff',
      'evening',
      'wrap',
      'escalation',
      'smtp',
      'broadcast',
      'reminder',
      'test',
    ],
  },
];

const UI_PREF_KEYS = [
  'pms_theme_mode',
  'pms_accent_color',
  'pms_card_style',
  'pms_density',
  'pms_font_scale',
  'pms_radius',
  'pms_reduced_motion',
  'pms_notif_prefs',
  'pms_workflow_prefs',
  'pms_session_timeout',
];

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function formatDateSample(format: DateFormat, date: Date): string {
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = String(date.getFullYear());
  if (format === 'dd/MM/yyyy') return `${dd}/${mm}/${yyyy}`;
  if (format === 'yyyy-MM-dd') return `${yyyy}-${mm}-${dd}`;
  return `${months[date.getMonth()]} ${date.getDate()}, ${yyyy}`;
}

function formatTimeSample(format: TimeFormat, date: Date): string {
  if (format === '24h') {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  const h = date.getHours();
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(date.getMinutes()).padStart(2, '0')} ${suffix}`;
}

function parseUserAgent(ua: string): { browser: string; os: string } {
  let browser = 'Web Browser';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('OPR/') || ua.includes('Opera')) browser = 'Opera';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Google Chrome';
  else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Apple Safari';

  let os = 'Desktop OS';
  if (ua.includes('Windows NT 10.0')) os = 'Windows 10/11';
  else if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS X')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';

  return { browser, os };
}

function playNotificationChime() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.06, now);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.26);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.09);
    gain2.gain.setValueAtTime(0.05, now + 0.09);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.09);
    osc2.stop(now + 0.44);
  } catch {
    // Web Audio API unavailable or blocked
  }
}

/* -------------------------------------------------------------------------- */
/*                              UI Subcomponents                              */
/* -------------------------------------------------------------------------- */

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
}> = ({ checked, onChange, disabled, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-copper-500/30 disabled:opacity-50 disabled:cursor-not-allowed ${
      checked
        ? 'bg-copper-600 border-copper-600'
        : 'bg-surface-subtle border-border hover:border-border-strong'
    }`}
  >
    <span
      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
        checked ? 'translate-x-4' : 'translate-x-0.5'
      }`}
    />
  </button>
);

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  fullWidth,
}: {
  options: { id: T; label: string; icon?: React.ReactNode }[];
  value: T;
  onChange: (val: T) => void;
  fullWidth?: boolean;
}) {
  return (
    <div
      className={`inline-flex items-center p-1 rounded-xl bg-surface-subtle border border-border gap-0.5 ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              fullWidth ? 'flex-1' : ''
            } ${
              active
                ? 'bg-surface text-text-primary shadow-subtle border border-border/80'
                : 'text-text-secondary hover:text-text-primary border border-transparent'
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const SectionCard: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, description, action, children }) => (
  <div className="bg-surface rounded-2xl border border-border shadow-card overflow-hidden">
    <div className="px-5 py-4 sm:px-6 border-b border-border flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-sm font-semibold text-text-primary tracking-tight">{title}</h2>
        {description && <p className="text-xs text-text-secondary mt-0.5">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
    <div className="p-5 sm:p-6">{children}</div>
  </div>
);

/* -------------------------------------------------------------------------- */
/*                               Main Component                               */
/* -------------------------------------------------------------------------- */

export const SettingsPage: React.FC = () => {
  const { user, refreshUser, logout } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const isAdmin = user?.role === 'ADMIN';
  const rawTab = searchParams.get('tab') || 'appearance';
  const normalizedTab = rawTab === 'password' ? 'security' : rawTab;
  const activeTab = !isAdmin && normalizedTab === 'automation' ? 'appearance' : normalizedTab;

  const [searchQuery, setSearchQuery] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isTestingEmail, setIsTestingEmail] = useState(false);
  const [isTriggeringMorning, setIsTriggeringMorning] = useState(false);
  const [isTriggeringEvening, setIsTriggeringEvening] = useState(false);
  const [isRefreshingCache, setIsRefreshingCache] = useState(false);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>(
    () => (localStorage.getItem('pms_prefs_last_synced') ? 'synced' : 'idle')
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() =>
    localStorage.getItem('pms_prefs_last_synced')
  );
  const autoSyncTimerRef = useRef<number | null>(null);

  const [showOldPw, setShowOldPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  /* -------------------------- Appearance State ---------------------------- */
  const [themeMode, setThemeMode] = useState<ThemeMode>(
    () => (localStorage.getItem('pms_theme_mode') as ThemeMode) || 'light'
  );
  const [accentColor, setAccentColor] = useState<string>(
    () => localStorage.getItem('pms_accent_color') || 'copper'
  );
  const [cardStyle, setCardStyle] = useState<CardStyle>(
    () => (localStorage.getItem('pms_card_style') as CardStyle) || '3d'
  );
  const [density, setDensity] = useState<Density>(
    () => (localStorage.getItem('pms_density') as Density) || 'comfortable'
  );
  const [fontScale, setFontScale] = useState<FontScale>(
    () => (localStorage.getItem('pms_font_scale') as FontScale) || 'md'
  );
  const [radiusStyle, setRadiusStyle] = useState<RadiusStyle>(
    () => (localStorage.getItem('pms_radius') as RadiusStyle) || 'rounded'
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(
    () => localStorage.getItem('pms_reduced_motion') === 'true'
  );

  /* ------------------------ Extended Profile State ------------------------ */
  const extProfileKey = `pms_profile_ext_${user?.id || 'default'}`;
  const [extProfile, setExtProfile] = useState<ExtendedProfile>(() =>
    safeParseJson<ExtendedProfile>(localStorage.getItem(extProfileKey), DEFAULT_EXT_PROFILE)
  );

  useEffect(() => {
    setExtProfile(
      safeParseJson<ExtendedProfile>(
        localStorage.getItem(`pms_profile_ext_${user?.id || 'default'}`),
        DEFAULT_EXT_PROFILE
      )
    );
  }, [user?.id]);

  /* -------------------------- Security State ------------------------------ */
  const [sessionTimeout, setSessionTimeout] = useState<string>(
    () => localStorage.getItem('pms_session_timeout') || '1h'
  );

  /* ------------------------ Notifications State --------------------------- */
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() =>
    safeParseJson<NotificationPrefs>(localStorage.getItem('pms_notif_prefs'), DEFAULT_NOTIF_PREFS)
  );

  /* --------------------------- Workflow State ----------------------------- */
  const [workflowPrefs, setWorkflowPrefs] = useState<WorkflowPrefs>(() =>
    safeParseJson<WorkflowPrefs>(localStorage.getItem('pms_workflow_prefs'), DEFAULT_WORKFLOW_PREFS)
  );

  /* --------------------------- Visible Categories ------------------------- */
  const availableCategories = useMemo(
    () => NAV_CATEGORIES.filter((c) => !c.adminOnly || isAdmin),
    [isAdmin]
  );

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return availableCategories;
    return availableCategories.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [availableCategories, searchQuery]);

  const groupedCategories = useMemo(() => {
    const groups: ('Workspace' | 'Account' | 'System')[] = ['Workspace', 'Account', 'System'];
    return groups
      .map((g) => ({
        name: g,
        items: filteredCategories.filter((c) => c.group === g),
      }))
      .filter((g) => g.items.length > 0);
  }, [filteredCategories]);

  useEffect(() => {
    if (
      searchQuery.trim() &&
      filteredCategories.length > 0 &&
      !filteredCategories.some((c) => c.id === activeTab)
    ) {
      setSearchParams({ tab: filteredCategories[0].id }, { replace: true });
    }
  }, [searchQuery, filteredCategories, activeTab, setSearchParams]);

  /* ----------------------------- Handlers --------------------------------- */
  const setTab = (tabId: string) => {
    setSearchParams({ tab: tabId });
  };

  const syncAllPrefsFromStorage = () => {
    setThemeMode((localStorage.getItem('pms_theme_mode') as ThemeMode) || 'light');
    setAccentColor(localStorage.getItem('pms_accent_color') || 'copper');
    setCardStyle((localStorage.getItem('pms_card_style') as CardStyle) || '3d');
    setDensity((localStorage.getItem('pms_density') as Density) || 'comfortable');
    setFontScale((localStorage.getItem('pms_font_scale') as FontScale) || 'md');
    setRadiusStyle((localStorage.getItem('pms_radius') as RadiusStyle) || 'rounded');
    setReducedMotion(localStorage.getItem('pms_reduced_motion') === 'true');
    setSessionTimeout(localStorage.getItem('pms_session_timeout') || '1h');
    setNotifPrefs(
      safeParseJson<NotificationPrefs>(localStorage.getItem('pms_notif_prefs'), DEFAULT_NOTIF_PREFS)
    );
    setWorkflowPrefs(
      safeParseJson<WorkflowPrefs>(
        localStorage.getItem('pms_workflow_prefs'),
        DEFAULT_WORKFLOW_PREFS
      )
    );
    setExtProfile(
      safeParseJson<ExtendedProfile>(localStorage.getItem(extProfileKey), DEFAULT_EXT_PROFILE)
    );
  };

  const collectLocalPreferences = (): Record<string, string> => {
    const payload: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        key.startsWith('pms_') &&
        key !== 'pms_token' &&
        key !== 'pms_prefs_last_synced'
      ) {
        const val = localStorage.getItem(key);
        if (val !== null) payload[key] = val;
      }
    }
    return payload;
  };

  const applyPreferencesRecord = (prefs: Record<string, unknown>): number => {
    let count = 0;
    for (const [k, v] of Object.entries(prefs)) {
      if (
        k.startsWith('pms_') &&
        k !== 'pms_token' &&
        k !== 'pms_prefs_last_synced' &&
        (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')
      ) {
        localStorage.setItem(k, String(v));
        count++;
      }
    }
    applyAllPreferences();
    window.dispatchEvent(new Event('pms_style_change'));
    syncAllPrefsFromStorage();
    return count;
  };

  const scheduleAutoSync = () => {
    if (!user) return;
    if (autoSyncTimerRef.current) {
      window.clearTimeout(autoSyncTimerRef.current);
    }
    setCloudSyncStatus('syncing');
    autoSyncTimerRef.current = window.setTimeout(async () => {
      try {
        await api.auth.updatePreferences(collectLocalPreferences());
        const stamp = new Date().toISOString();
        localStorage.setItem('pms_prefs_last_synced', stamp);
        setLastSyncedAt(stamp);
        setCloudSyncStatus('synced');
      } catch {
        setCloudSyncStatus('error');
      }
    }, 650);
  };

  useEffect(() => {
    return () => {
      if (autoSyncTimerRef.current) {
        window.clearTimeout(autoSyncTimerRef.current);
      }
    };
  }, []);

  const handleSaveToCloud = async () => {
    setIsSavingCloud(true);
    setCloudSyncStatus('syncing');
    try {
      await api.auth.updatePreferences(collectLocalPreferences());
      const stamp = new Date().toISOString();
      localStorage.setItem('pms_prefs_last_synced', stamp);
      setLastSyncedAt(stamp);
      setCloudSyncStatus('synced');
      toast.success('Preferences saved to cloud');
    } catch (err: any) {
      setCloudSyncStatus('error');
      toast.error(err?.response?.data?.detail || 'Failed to save preferences to cloud');
    } finally {
      setIsSavingCloud(false);
    }
  };

  const handleLoadFromCloud = async () => {
    setIsLoadingCloud(true);
    setCloudSyncStatus('syncing');
    try {
      const res = await api.auth.getPreferences();
      const prefs = res?.preferences;
      if (!prefs || typeof prefs !== 'object' || Object.keys(prefs).length === 0) {
        setCloudSyncStatus('idle');
        toast.success('No saved cloud preferences found yet');
        return;
      }
      const count = applyPreferencesRecord(prefs);
      const stamp = new Date().toISOString();
      localStorage.setItem('pms_prefs_last_synced', stamp);
      setLastSyncedAt(stamp);
      setCloudSyncStatus('synced');
      toast.success(`Loaded ${count} preference setting(s) from cloud`);
    } catch (err: any) {
      setCloudSyncStatus('error');
      toast.error(err?.response?.data?.detail || 'Failed to load preferences from cloud');
    } finally {
      setIsLoadingCloud(false);
    }
  };

  const handleApplyTheme = (mode: ThemeMode) => {
    setThemeMode(mode);
    localStorage.setItem('pms_theme_mode', mode);
    applyThemeConfig(mode === 'system' ? undefined : mode, accentColor);
    applyAllPreferences();
    scheduleAutoSync();
    toast.success(
      mode === 'system'
        ? 'Theme synced to System preference'
        : `Theme switched to ${mode === 'dark' ? 'Dark' : 'Light'} mode`
    );
  };

  const handleApplyAccent = (id: string) => {
    setAccentColor(id);
    localStorage.setItem('pms_accent_color', id);
    applyAllPreferences();
    scheduleAutoSync();
    const label = ACCENT_COLORS.find((c) => c.id === id)?.name || id;
    toast.success(`Accent color set to ${label}`);
  };

  const handleApplyCardStyle = (style: CardStyle) => {
    setCardStyle(style);
    localStorage.setItem('pms_card_style', style);
    applyAllPreferences();
    window.dispatchEvent(new Event('pms_style_change'));
    scheduleAutoSync();
    const labels: Record<CardStyle, string> = {
      '3d': 'Elevated',
      flat: 'Minimal Flat',
      glass: 'Frosted Glass',
    };
    toast.success(`Card style set to ${labels[style]}`);
  };

  const handleApplyDensity = (next: Density) => {
    setDensity(next);
    localStorage.setItem('pms_density', next);
    applyAllPreferences();
    scheduleAutoSync();
    toast.success(`UI density set to ${next}`);
  };

  const handleApplyFontScale = (next: FontScale) => {
    setFontScale(next);
    localStorage.setItem('pms_font_scale', next);
    applyAllPreferences();
    scheduleAutoSync();
    const labels: Record<FontScale, string> = { sm: 'Compact', md: 'Default', lg: 'Large' };
    toast.success(`Font scale set to ${labels[next]}`);
  };

  const handleApplyRadius = (next: RadiusStyle) => {
    setRadiusStyle(next);
    localStorage.setItem('pms_radius', next);
    applyAllPreferences();
    scheduleAutoSync();
    toast.success(`Corner style set to ${next}`);
  };

  const handleToggleReducedMotion = (checked: boolean) => {
    setReducedMotion(checked);
    localStorage.setItem('pms_reduced_motion', String(checked));
    applyAllPreferences();
    scheduleAutoSync();
    toast.success(checked ? 'Reduced motion enabled' : 'Standard animations restored');
  };

  const handleResetAppearance = () => {
    localStorage.setItem('pms_theme_mode', 'light');
    localStorage.setItem('pms_accent_color', 'copper');
    localStorage.setItem('pms_card_style', '3d');
    localStorage.setItem('pms_density', 'comfortable');
    localStorage.setItem('pms_font_scale', 'md');
    localStorage.setItem('pms_radius', 'rounded');
    localStorage.setItem('pms_reduced_motion', 'false');
    setThemeMode('light');
    setAccentColor('copper');
    setCardStyle('3d');
    setDensity('comfortable');
    setFontScale('md');
    setRadiusStyle('rounded');
    setReducedMotion(false);
    applyAllPreferences();
    window.dispatchEvent(new Event('pms_style_change'));
    scheduleAutoSync();
    toast.success('Appearance reset to defaults');
  };

  const updateNotifPref = <K extends keyof NotificationPrefs>(
    key: K,
    value: NotificationPrefs[K]
  ) => {
    setNotifPrefs((prev) => {
      const next = { ...prev, [key]: value };
      localStorage.setItem('pms_notif_prefs', JSON.stringify(next));
      return next;
    });
    scheduleAutoSync();
  };

  const updateWorkflowPref = <K extends keyof WorkflowPrefs>(
    key: K,
    value: WorkflowPrefs[K]
  ) => {
    setWorkflowPrefs((prev) => {
      const next = { ...prev, [key]: value };
      localStorage.setItem('pms_workflow_prefs', JSON.stringify(next));
      return next;
    });
    scheduleAutoSync();
  };

  const handleSaveExtendedProfile = () => {
    localStorage.setItem(extProfileKey, JSON.stringify(extProfile));
    scheduleAutoSync();
    toast.success('Extended profile details saved locally');
  };

  const handleSessionTimeoutChange = (val: string) => {
    setSessionTimeout(val);
    localStorage.setItem('pms_session_timeout', val);
    scheduleAutoSync();
    toast.success(`Session timeout preference set to ${val}`);
  };

  const handleSendTestToast = () => {
    if (notifPrefs.soundAlerts) {
      playNotificationChime();
    }
    toast.success(
      notifPrefs.soundAlerts
        ? 'Test notification delivered with subtle chime'
        : 'Test notification delivered cleanly'
    );
  };

  const handleCopyWorkspaceUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      toast.success('Workspace URL copied to clipboard');
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      toast.error('Failed to copy URL');
    }
  };

  const handleExportPreferences = () => {
    const payload: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('pms_') && key !== 'pms_token') {
        const val = localStorage.getItem(key);
        if (val !== null) payload[key] = val;
      }
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `pms-preferences-${stamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Preferences exported as JSON');
  };

  const handleImportPreferences = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Invalid JSON structure');
      }
      let count = 0;
      for (const [k, v] of Object.entries(parsed)) {
        if (k.startsWith('pms_') && k !== 'pms_token' && typeof v === 'string') {
          localStorage.setItem(k, v);
          count++;
        }
      }
      applyAllPreferences();
      window.dispatchEvent(new Event('pms_style_change'));
      syncAllPrefsFromStorage();
      toast.success(`Imported ${count} preference setting(s)`);
    } catch {
      toast.error('Invalid preferences JSON file');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const handleClearDayPlan = () => {
    const removed: string[] = [];
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.toLowerCase().includes('day_plan') ||
          key.toLowerCase().includes('dayplan') ||
          key.startsWith('pms_day_plan'))
      ) {
        removed.push(key);
        localStorage.removeItem(key);
      }
    }
    toast.success(
      removed.length > 0
        ? `Cleared ${removed.length} local Day Plan note(s)`
        : 'No local Day Plan notes found'
    );
  };

  const handleClearUiCache = () => {
    UI_PREF_KEYS.forEach((k) => localStorage.removeItem(k));
    applyAllPreferences();
    window.dispatchEvent(new Event('pms_style_change'));
    syncAllPrefsFromStorage();
    toast.success('UI preferences cache cleared and reset');
  };

  const handleRefreshWorkspaceCache = async () => {
    setIsRefreshingCache(true);
    try {
      await queryClient.invalidateQueries();
      toast.success('Workspace data cache refreshed');
    } finally {
      setIsRefreshingCache(false);
    }
  };

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  /* --------------------------- Avatar Upload ------------------------------ */
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setIsUploadingPhoto(true);
    try {
      const res = await api.users.uploadAvatar(file);
      await refreshUser();
      toast.success(res.message || 'Profile picture updated successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to upload photo');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  /* ---------------------------- Profile Form ------------------------------ */
  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
    watch: watchProfile,
    reset: resetProfileForm,
    formState: { errors: profileErrors, isSubmitting: isSubmittingProfile },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: user?.full_name || '',
      email: user?.email || '',
    },
  });

  useEffect(() => {
    if (user) {
      resetProfileForm({
        full_name: user.full_name || '',
        email: user.email || '',
      });
    }
  }, [user, resetProfileForm]);

  const watchedFullName = watchProfile('full_name') || user?.full_name || user?.username || 'User';

  const onProfileSubmit = async (data: ProfileFormData) => {
    try {
      await api.auth.updateProfile(data);
      await refreshUser();
      toast.success('Profile updated successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to update profile');
    }
  };

  /* --------------------------- Password Form ------------------------------ */
  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
    watch: watchPassword,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors, isSubmitting: isSubmittingPassword },
  } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      old_password: '',
      new_password: '',
      confirm_password: '',
    },
  });

  const watchedNewPassword = watchPassword('new_password') || '';
  const pwRules = useMemo(
    () => [
      { id: 'len', label: 'At least 8 characters', ok: watchedNewPassword.length >= 8 },
      { id: 'upper', label: 'One uppercase letter (A-Z)', ok: /[A-Z]/.test(watchedNewPassword) },
      { id: 'num', label: 'One number (0-9)', ok: /\d/.test(watchedNewPassword) },
      {
        id: 'sym',
        label: 'One special symbol (!@#$...)',
        ok: /[^A-Za-z0-9]/.test(watchedNewPassword),
      },
    ],
    [watchedNewPassword]
  );

  const pwScore = pwRules.filter((r) => r.ok).length;
  const pwStrengthMeta = useMemo(() => {
    if (!watchedNewPassword) return { label: 'None', color: 'bg-border', text: 'text-text-muted' };
    if (pwScore <= 1) return { label: 'Weak', color: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400' };
    if (pwScore === 2) return { label: 'Fair', color: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' };
    if (pwScore === 3) return { label: 'Good', color: 'bg-blue-500', text: 'text-blue-600 dark:text-blue-400' };
    return { label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' };
  }, [watchedNewPassword, pwScore]);

  const onPasswordSubmit = async (data: PasswordFormData) => {
    try {
      await api.auth.changePassword(data.old_password, data.new_password);
      resetPasswordForm();
      toast.success('Password changed successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to change password');
    }
  };

  /* --------------------------- Automation API ----------------------------- */
  const handleTriggerMorning = async () => {
    setIsTriggeringMorning(true);
    try {
      const res = await api.tasks.triggerMorningReminder(true);
      toast.success(`Morning reminder sent to ${res.reminders_sent || 0} active engineer(s)`);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to trigger morning broadcast');
    } finally {
      setIsTriggeringMorning(false);
    }
  };

  const handleTriggerEvening = async () => {
    setIsTriggeringEvening(true);
    try {
      const res = await api.tasks.triggerEveningReminder();
      toast.success(
        `Evening wrap-up dispatched to ${res.reminders_sent || 0} engineer(s) with PMs in CC`
      );
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to trigger evening broadcast');
    } finally {
      setIsTriggeringEvening(false);
    }
  };

  const handleSendTestEmail = async () => {
    setIsTestingEmail(true);
    try {
      await api.tasks.triggerMorningReminder(true);
      toast.success(`Test email dispatched to ${user?.email || 'your account'}`);
    } catch {
      toast.error('Failed to send test email');
    } finally {
      setIsTestingEmail(false);
    }
  };

  const sessionInfo = useMemo(() => parseUserAgent(navigator.userAgent || ''), []);
  const nowSample = useMemo(() => new Date(), []);

  /* ------------------------------------------------------------------------ */
  /*                                  Render                                  */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6 pb-8">
      {/* Top Header + Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary tracking-tight">Settings</h1>
          <p className="text-xs text-text-secondary mt-1">
            Personalize appearance, identity, security, workflow defaults, and workspace integrations.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter settings..."
            className="w-full h-9 pl-9 pr-8 rounded-xl bg-surface border border-border text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-copper-500/25 focus:border-copper-600 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Cloud Preferences Sync Bar */}
      <div className="bg-surface rounded-2xl border border-border shadow-card px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
              cloudSyncStatus === 'error'
                ? 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
                : cloudSyncStatus === 'synced'
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                  : 'bg-copper-50 border-copper-200/70 dark:border-copper-500/30 text-copper-700'
            }`}
          >
            {cloudSyncStatus === 'syncing' ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : cloudSyncStatus === 'error' ? (
              <CloudOff className="w-4 h-4" />
            ) : (
              <Cloud className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-text-primary">
                Cloud Preferences Sync
              </span>
              <span
                className={`text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded-full border ${
                  cloudSyncStatus === 'syncing'
                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                    : cloudSyncStatus === 'synced'
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                      : cloudSyncStatus === 'error'
                        ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20'
                        : 'bg-surface-subtle text-text-muted border-border'
                }`}
              >
                {cloudSyncStatus === 'syncing'
                  ? 'Syncing'
                  : cloudSyncStatus === 'synced'
                    ? 'Synced'
                    : cloudSyncStatus === 'error'
                      ? 'Offline'
                      : 'Ready'}
              </span>
            </div>
            <p className="text-[11px] text-text-muted mt-0.5 truncate tabular-nums">
              {lastSyncedAt
                ? `Last synced ${new Date(lastSyncedAt).toLocaleString()} · Changes auto-sync in background`
                : 'Sync your theme, density, notifications, and workflow defaults across devices.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<CloudDownload className="w-3.5 h-3.5" />}
            isLoading={isLoadingCloud}
            onClick={handleLoadFromCloud}
          >
            Load from Cloud
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<CloudUpload className="w-3.5 h-3.5" />}
            isLoading={isSavingCloud}
            onClick={handleSaveToCloud}
          >
            Save to Cloud
          </Button>
        </div>
      </div>

      {/* Mobile Horizontal Pill Nav */}
      <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {filteredCategories.map((cat) => {
          const isActive = cat.id === activeTab;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setTab(cat.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                isActive
                  ? 'bg-copper-50 text-copper-700 border-copper-200/80 dark:border-copper-500/30 shadow-subtle'
                  : 'bg-surface text-text-secondary border-border hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              {cat.icon}
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split Layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Vertical Sidebar (Desktop) */}
        <aside className="hidden lg:flex flex-col w-60 shrink-0 sticky top-6 gap-5">
          {groupedCategories.length === 0 ? (
            <div className="p-4 rounded-xl bg-surface border border-border text-xs text-text-muted">
              No settings match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            groupedCategories.map((group) => (
              <div key={group.name} className="flex flex-col gap-1">
                <span className="px-3 mb-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  {group.name}
                </span>
                {group.items.map((cat) => {
                  const isActive = cat.id === activeTab;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setTab(cat.id)}
                      className={`group flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition-all border ${
                        isActive
                          ? 'bg-copper-50 text-copper-700 border-copper-200/80 dark:border-copper-500/30 shadow-subtle'
                          : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover border-transparent'
                      }`}
                    >
                      <span
                        className={`shrink-0 transition-colors ${
                          isActive
                            ? 'text-copper-600'
                            : 'text-text-muted group-hover:text-text-primary'
                        }`}
                      >
                        {cat.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-medium truncate">{cat.label}</span>
                          {cat.adminOnly && (
                            <span className="text-[9px] font-mono uppercase font-semibold px-1.5 py-0.5 rounded bg-surface-subtle text-text-muted border border-border">
                              Admin
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </aside>

        {/* Active Panel Content */}
        <div className="flex-1 min-w-0 w-full flex flex-col gap-5">
          {/* ============================================================== */}
          {/* 1. APPEARANCE                                                  */}
          {/* ============================================================== */}
          {activeTab === 'appearance' && (
            <>
              <SectionCard
                title="Theme Mode"
                description="Choose how the workspace interface renders across light, dark, or OS preference."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                    onClick={handleResetAppearance}
                  >
                    Reset Appearance
                  </Button>
                }
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Light Card */}
                  <button
                    type="button"
                    onClick={() => handleApplyTheme('light')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col gap-3 ${
                      themeMode === 'light'
                        ? 'border-copper-600 bg-copper-50/50 ring-2 ring-copper-500/20 shadow-card'
                        : 'border-border hover:border-border-strong bg-surface hover:bg-surface-hover/50'
                    }`}
                  >
                    <div className="w-full h-20 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex shadow-subtle">
                      <div className="w-9 bg-white border-r border-slate-200 p-1.5 flex flex-col gap-1">
                        <div className="h-1.5 w-full rounded bg-amber-500" />
                        <div className="h-1 w-4/5 rounded bg-slate-200" />
                        <div className="h-1 w-3/4 rounded bg-slate-200" />
                      </div>
                      <div className="flex-1 p-2 flex flex-col gap-1.5">
                        <div className="h-2 w-1/2 rounded bg-slate-300" />
                        <div className="grid grid-cols-2 gap-1.5 flex-1">
                          <div className="rounded bg-white border border-slate-200" />
                          <div className="rounded bg-white border border-slate-200" />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sun className="w-4 h-4 text-amber-600" />
                        <div>
                          <span className="text-xs font-semibold text-text-primary block">Light</span>
                          <span className="text-[11px] text-text-muted">Crisp Slate</span>
                        </div>
                      </div>
                      {themeMode === 'light' && (
                        <span className="w-5 h-5 rounded-full bg-copper-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Dark Card */}
                  <button
                    type="button"
                    onClick={() => handleApplyTheme('dark')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col gap-3 ${
                      themeMode === 'dark'
                        ? 'border-copper-600 bg-copper-50/50 ring-2 ring-copper-500/20 shadow-card'
                        : 'border-border hover:border-border-strong bg-surface hover:bg-surface-hover/50'
                    }`}
                  >
                    <div className="w-full h-20 rounded-lg border border-slate-800 bg-slate-950 overflow-hidden flex shadow-subtle">
                      <div className="w-9 bg-slate-900 border-r border-slate-800 p-1.5 flex flex-col gap-1">
                        <div className="h-1.5 w-full rounded bg-amber-500" />
                        <div className="h-1 w-4/5 rounded bg-slate-700" />
                        <div className="h-1 w-3/4 rounded bg-slate-700" />
                      </div>
                      <div className="flex-1 p-2 flex flex-col gap-1.5">
                        <div className="h-2 w-1/2 rounded bg-slate-700" />
                        <div className="grid grid-cols-2 gap-1.5 flex-1">
                          <div className="rounded bg-slate-900 border border-slate-800" />
                          <div className="rounded bg-slate-900 border border-slate-800" />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Moon className="w-4 h-4 text-amber-400" />
                        <div>
                          <span className="text-xs font-semibold text-text-primary block">Dark</span>
                          <span className="text-[11px] text-text-muted">Obsidian</span>
                        </div>
                      </div>
                      {themeMode === 'dark' && (
                        <span className="w-5 h-5 rounded-full bg-copper-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </button>

                  {/* System Auto Card */}
                  <button
                    type="button"
                    onClick={() => handleApplyTheme('system')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col gap-3 ${
                      themeMode === 'system'
                        ? 'border-copper-600 bg-copper-50/50 ring-2 ring-copper-500/20 shadow-card'
                        : 'border-border hover:border-border-strong bg-surface hover:bg-surface-hover/50'
                    }`}
                  >
                    <div className="w-full h-20 rounded-lg border border-slate-400/50 overflow-hidden flex shadow-subtle">
                      <div className="w-1/2 bg-slate-50 p-1.5 flex flex-col gap-1 border-r border-slate-300/60">
                        <div className="h-1.5 w-4/5 rounded bg-amber-500" />
                        <div className="flex-1 rounded bg-white border border-slate-200 mt-1" />
                      </div>
                      <div className="w-1/2 bg-slate-950 p-1.5 flex flex-col gap-1">
                        <div className="h-1.5 w-4/5 rounded bg-amber-400" />
                        <div className="flex-1 rounded bg-slate-900 border border-slate-800 mt-1" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Monitor className="w-4 h-4 text-text-secondary" />
                        <div>
                          <span className="text-xs font-semibold text-text-primary block">
                            System Auto
                          </span>
                          <span className="text-[11px] text-text-muted">Matches OS</span>
                        </div>
                      </div>
                      {themeMode === 'system' && (
                        <span className="w-5 h-5 rounded-full bg-copper-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </button>
                </div>
              </SectionCard>

              <SectionCard
                title="Accent Color"
                description="Select the primary accent used for buttons, focus rings, active indicators, and links."
              >
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {ACCENT_COLORS.map((c) => {
                    const active = accentColor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleApplyAccent(c.id)}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all ${
                          active
                            ? 'border-copper-600 bg-copper-50 ring-2 ring-copper-500/20 shadow-subtle'
                            : 'border-border bg-surface hover:border-border-strong hover:bg-surface-hover'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center shadow-sm"
                          style={{ backgroundColor: c.hex }}
                        >
                          {active && <Check className="w-2.5 h-2.5 text-white" />}
                        </span>
                        <div className="min-w-0">
                          <span className="text-xs font-medium text-text-primary block truncate">
                            {c.name}
                          </span>
                          <span className="text-[10px] font-mono text-text-muted uppercase">
                            {c.hex}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </SectionCard>

              <SectionCard
                title="Card Presentation"
                description="Customize how project and workspace cards render across dashboards and boards."
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        id: '3d' as CardStyle,
                        title: 'Elevated',
                        sub: 'Top accent & shadow',
                        icon: <LayoutGrid className="w-4 h-4" />,
                      },
                      {
                        id: 'flat' as CardStyle,
                        title: 'Minimal',
                        sub: 'Crisp hairline border',
                        icon: <Cpu className="w-4 h-4" />,
                      },
                      {
                        id: 'glass' as CardStyle,
                        title: 'Frosted Glass',
                        sub: 'Translucent blur surface',
                        icon: <Sparkles className="w-4 h-4" />,
                      },
                    ] as const
                  ).map((opt) => {
                    const active = cardStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleApplyCardStyle(opt.id)}
                        className={`p-4 rounded-xl border flex items-center justify-between text-left transition-all ${
                          active
                            ? 'border-copper-600 bg-copper-50 ring-2 ring-copper-500/20'
                            : 'border-border bg-surface-subtle/40 hover:border-border-strong hover:bg-surface-hover'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-copper-50 border-copper-200/70 dark:border-copper-500/30 text-copper-700'
                                : 'bg-surface border-border text-text-secondary'
                            }`}
                          >
                            {opt.icon}
                          </div>
                          <div className="min-w-0">
                            <span className="text-xs font-semibold text-text-primary block truncate">
                              {opt.title}
                            </span>
                            <span className="text-[11px] text-text-muted block truncate">
                              {opt.sub}
                            </span>
                          </div>
                        </div>
                        {active && <Check className="w-4 h-4 text-copper-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </SectionCard>

              <SectionCard
                title="Layout, Typography & Motion"
                description="Fine-tune spacing density, font scale, corner rounding, and motion accessibility."
              >
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">UI Density</span>
                      <span className="text-[11px] text-text-muted">
                        Adjust padding and vertical rhythm across workspace pages.
                      </span>
                    </div>
                    <SegmentedControl<Density>
                      value={density}
                      onChange={handleApplyDensity}
                      options={[
                        { id: 'compact', label: 'Compact' },
                        { id: 'comfortable', label: 'Comfortable' },
                        { id: 'spacious', label: 'Spacious' },
                      ]}
                    />
                  </div>

                  <hr className="border-border" />

                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-semibold text-text-primary block">
                          Font Scale
                        </span>
                        <span className="text-[11px] text-text-muted">
                          Changes root text sizing immediately across the entire app.
                        </span>
                      </div>
                      <SegmentedControl<FontScale>
                        value={fontScale}
                        onChange={handleApplyFontScale}
                        options={[
                          { id: 'sm', label: 'Small' },
                          { id: 'md', label: 'Default' },
                          { id: 'lg', label: 'Large' },
                        ]}
                      />
                    </div>
                    <div className="p-3.5 rounded-xl bg-surface-subtle border border-border flex flex-wrap items-baseline justify-between gap-2">
                      <span
                        className={`font-medium text-text-primary ${
                          fontScale === 'sm'
                            ? 'text-xs'
                            : fontScale === 'lg'
                              ? 'text-base'
                              : 'text-sm'
                        }`}
                      >
                        Live Preview: Firmware Rev 2.4 milestone is on schedule.
                      </span>
                      <span className="text-[11px] font-mono text-text-muted tabular-nums">
                        {fontScale === 'sm' ? '14px' : fontScale === 'lg' ? '16px' : '15px'} base
                      </span>
                    </div>
                  </div>

                  <hr className="border-border" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Corner Style
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Choose sharp technical corners, balanced rounded edges, or soft pills.
                      </span>
                    </div>
                    <SegmentedControl<RadiusStyle>
                      value={radiusStyle}
                      onChange={handleApplyRadius}
                      options={[
                        { id: 'sharp', label: 'Sharp' },
                        { id: 'rounded', label: 'Rounded' },
                        { id: 'pill', label: 'Pill' },
                      ]}
                    />
                  </div>

                  <hr className="border-border" />

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Reduced Motion
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Minimize CSS transitions and animations for focus and accessibility.
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={reducedMotion}
                      onChange={handleToggleReducedMotion}
                      ariaLabel="Toggle reduced motion"
                    />
                  </div>
                </div>
              </SectionCard>
            </>
          )}

          {/* ============================================================== */}
          {/* 2. PROFILE & IDENTITY                                          */}
          {/* ============================================================== */}
          {activeTab === 'profile' && (
            <>
              {/* Live Profile Card Preview */}
              <div className="bg-surface rounded-2xl border border-border shadow-card overflow-hidden">
                <div className="h-24 bg-gradient-to-r from-copper-600/20 via-surface-subtle to-copper-500/10 border-b border-border relative" />
                <div className="px-6 pb-6 -mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                    <Avatar
                      name={watchedFullName}
                      src={user?.avatar_url}
                      size="xl"
                      className="w-20 h-20 text-xl border-4 border-surface shadow-elevated ring-1 ring-border"
                    />
                    <div className="pb-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-text-primary tracking-tight">
                          {watchedFullName}
                        </h2>
                        <span className="text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded-md bg-copper-50 text-copper-700 border border-copper-200/80 dark:border-copper-500/30">
                          {user?.role || 'ENGINEER'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary mt-1">
                        {extProfile.jobTitle && (
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="w-3 h-3 text-text-muted" />
                            {extProfile.jobTitle}
                          </span>
                        )}
                        {extProfile.department && (
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-text-muted" />
                            {extProfile.department}
                          </span>
                        )}
                        {extProfile.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-text-muted" />
                            {extProfile.location}
                          </span>
                        )}
                        {!extProfile.jobTitle && !extProfile.department && !extProfile.location && (
                          <span className="text-text-muted">{user?.email}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handlePhotoUpload}
                      accept="image/png, image/jpeg, image/webp, image/gif"
                      className="hidden"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Upload className="w-3.5 h-3.5" />}
                      isLoading={isUploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Upload Photo
                    </Button>
                  </div>
                </div>
                {extProfile.bio && (
                  <div className="px-6 pb-5 pt-0">
                    <p className="text-xs text-text-secondary leading-relaxed border-t border-border pt-3">
                      {extProfile.bio}
                    </p>
                  </div>
                )}
              </div>

              <SectionCard
                title="Account Identity"
                description="Synced with your primary workspace account across projects and comments."
              >
                <form
                  onSubmit={handleSubmitProfile(onProfileSubmit)}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                >
                  <Input
                    label="Full Name"
                    {...registerProfile('full_name')}
                    error={profileErrors.full_name?.message}
                    placeholder="e.g. Alex Engineer"
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    {...registerProfile('email')}
                    error={profileErrors.email?.message}
                    placeholder="engineer@company.com"
                  />
                  <div className="sm:col-span-2 flex items-center justify-between pt-2">
                    <span className="text-[11px] text-text-muted">
                      Avatar max size: 5 MB (JPG, PNG, WEBP)
                    </span>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={isSubmittingProfile}
                    >
                      Save Account Identity
                    </Button>
                  </div>
                </form>
              </SectionCard>

              <SectionCard
                title="Extended Profile Details"
                description="Role context and metadata stored locally for this browser profile."
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Job Title"
                    value={extProfile.jobTitle}
                    onChange={(e) => setExtProfile((p) => ({ ...p, jobTitle: e.target.value }))}
                    placeholder="e.g. Senior Embedded Engineer"
                  />
                  <Input
                    label="Department"
                    value={extProfile.department}
                    onChange={(e) => setExtProfile((p) => ({ ...p, department: e.target.value }))}
                    placeholder="e.g. Hardware & Firmware"
                  />
                  <Input
                    label="Location"
                    value={extProfile.location}
                    onChange={(e) => setExtProfile((p) => ({ ...p, location: e.target.value }))}
                    placeholder="e.g. Bengaluru, IN"
                  />
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-text-secondary">Timezone</label>
                    <select
                      value={extProfile.timezone}
                      onChange={(e) => setExtProfile((p) => ({ ...p, timezone: e.target.value }))}
                      className="h-9 px-3 rounded-lg bg-surface border border-border text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-copper-500/25 focus:border-copper-600"
                    >
                      {TIMEZONES.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2 flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-text-secondary">Bio</label>
                    <textarea
                      rows={3}
                      value={extProfile.bio}
                      onChange={(e) => setExtProfile((p) => ({ ...p, bio: e.target.value }))}
                      placeholder="Short engineering summary or current focus areas..."
                      className="p-3 rounded-lg bg-surface border border-border text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-copper-500/25 focus:border-copper-600 resize-none"
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end pt-1">
                    <Button variant="primary" size="sm" onClick={handleSaveExtendedProfile}>
                      Save Profile Details
                    </Button>
                  </div>
                </div>
              </SectionCard>
            </>
          )}

          {/* ============================================================== */}
          {/* 3. SECURITY & PRIVACY                                          */}
          {/* ============================================================== */}
          {activeTab === 'security' && (
            <>
              <SectionCard
                title="Change Password"
                description="Use a strong, unique password with letters, numbers, and symbols."
              >
                <form
                  onSubmit={handleSubmitPassword(onPasswordSubmit)}
                  className="flex flex-col gap-4 max-w-lg"
                >
                  <div className="relative">
                    <Input
                      label="Current Password"
                      type={showOldPw ? 'text' : 'password'}
                      {...registerPassword('old_password')}
                      placeholder="Enter current password"
                      error={passwordErrors.old_password?.message}
                    />
                    <button
                      type="button"
                      onClick={() => setShowOldPw((v) => !v)}
                      aria-label="Toggle password visibility"
                      className="absolute right-3 top-[30px] text-text-muted hover:text-text-primary"
                    >
                      {showOldPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="relative">
                    <Input
                      label="New Password"
                      type={showNewPw ? 'text' : 'password'}
                      {...registerPassword('new_password')}
                      placeholder="Minimum 8 characters"
                      error={passwordErrors.new_password?.message}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      aria-label="Toggle new password visibility"
                      className="absolute right-3 top-[30px] text-text-muted hover:text-text-primary"
                    >
                      {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Live Password Strength Meter */}
                  <div className="p-3.5 rounded-xl bg-surface-subtle border border-border flex flex-col gap-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-secondary font-medium">Password Strength</span>
                      <span className={`font-semibold ${pwStrengthMeta.text}`}>
                        {pwStrengthMeta.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`h-1.5 rounded-full transition-colors ${
                            pwScore >= step ? pwStrengthMeta.color : 'bg-border'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                      {pwRules.map((rule) => (
                        <div
                          key={rule.id}
                          className={`flex items-center gap-1.5 text-[11px] ${
                            rule.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-text-muted'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{rule.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="relative">
                    <Input
                      label="Confirm New Password"
                      type={showConfirmPw ? 'text' : 'password'}
                      {...registerPassword('confirm_password')}
                      placeholder="Re-enter new password"
                      error={passwordErrors.confirm_password?.message}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((v) => !v)}
                      aria-label="Toggle confirm password visibility"
                      className="absolute right-3 top-[30px] text-text-muted hover:text-text-primary"
                    >
                      {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="pt-1">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      leftIcon={<Key className="w-3.5 h-3.5" />}
                      isLoading={isSubmittingPassword}
                    >
                      Update Password
                    </Button>
                  </div>
                </form>
              </SectionCard>

              <SectionCard
                title="Session & Device"
                description="Review your active browser session and configure preferred inactivity timeout."
              >
                <div className="flex flex-col gap-5">
                  <div className="p-4 rounded-xl bg-surface-subtle border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center text-text-secondary shrink-0">
                        <Laptop className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-text-primary">
                            {sessionInfo.browser} on {sessionInfo.os}
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Active Session
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-text-muted mt-1 break-all">
                          {window.location.origin}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<LogOut className="w-3.5 h-3.5" />}
                      onClick={handleSignOut}
                    >
                      Sign Out
                    </Button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Session Timeout Preference
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Target idle window stored locally for this workstation.
                      </span>
                    </div>
                    <select
                      value={sessionTimeout}
                      onChange={(e) => handleSessionTimeoutChange(e.target.value)}
                      className="h-9 px-3 rounded-lg bg-surface border border-border text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-copper-500/25 focus:border-copper-600"
                    >
                      {SESSION_TIMEOUTS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Two-Factor & Passkeys"
                description="Additional hardware-backed and TOTP verification readiness."
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-copper-50 border border-copper-200/70 dark:border-copper-500/30 flex items-center justify-center text-copper-700 shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-text-primary">
                          2FA / Passkey Readiness
                        </span>
                        <span className="text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded bg-surface-subtle text-text-muted border border-border">
                          Planned
                        </span>
                      </div>
                      <p className="text-xs text-text-secondary mt-0.5">
                        Google OAuth 2.0 SSO is active. Hardware passkey (WebAuthn) and TOTP enrollment are staged for a future release.
                      </p>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-text-muted shrink-0">
                    <Lock className="w-3.5 h-3.5" />
                    Enforced via SSO
                  </div>
                </div>
              </SectionCard>
            </>
          )}

          {/* ============================================================== */}
          {/* 4. NOTIFICATIONS                                               */}
          {/* ============================================================== */}
          {activeTab === 'notifications' && (
            <>
              <SectionCard
                title="Alert Preferences"
                description="Control which workspace events trigger alerts and subtle audio cues."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Bell className="w-3.5 h-3.5" />}
                    onClick={handleSendTestToast}
                  >
                    Send Test Toast
                  </Button>
                }
              >
                <div className="divide-y divide-border">
                  {(
                    [
                      {
                        key: 'emailDigest' as const,
                        label: 'Email Digest',
                        desc: 'Daily morning summary of pending tasks and project updates.',
                      },
                      {
                        key: 'taskAssigned' as const,
                        label: 'Task Assigned',
                        desc: 'Alert immediately when a task is assigned to you.',
                      },
                      {
                        key: 'mentions' as const,
                        label: '@Mentions',
                        desc: 'Notify when a teammate mentions you in comments or messages.',
                      },
                      {
                        key: 'statusChanges' as const,
                        label: 'Status Changes',
                        desc: 'Updates when followed tasks move across board columns.',
                      },
                      {
                        key: 'overdueEscalations' as const,
                        label: 'Overdue Escalations',
                        desc: 'High-priority reminders for delayed tasks nearing milestones.',
                      },
                      {
                        key: 'vaultUploads' as const,
                        label: 'Vault Uploads',
                        desc: 'Alert when new schematics, CAD files, or docs are uploaded.',
                      },
                      {
                        key: 'systemAlerts' as const,
                        label: 'System Alerts',
                        desc: 'Important workspace maintenance and deployment notices.',
                      },
                      {
                        key: 'soundAlerts' as const,
                        label: 'Sound Alerts',
                        desc: 'Play a subtle Web Audio chime on test and incoming notifications.',
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-text-primary">
                            {item.label}
                          </span>
                          {item.key === 'soundAlerts' && (
                            <Volume2 className="w-3.5 h-3.5 text-text-muted" />
                          )}
                        </div>
                        <p className="text-[11px] text-text-muted mt-0.5">{item.desc}</p>
                      </div>
                      <ToggleSwitch
                        checked={notifPrefs[item.key]}
                        onChange={(val) => updateNotifPref(item.key, val)}
                        ariaLabel={item.label}
                      />
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard
                title="Quiet Hours"
                description="Mute non-critical workspace alerts during focus or off-duty hours."
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-text-secondary" />
                      <div>
                        <span className="text-xs font-semibold text-text-primary block">
                          Enable Quiet Hours
                        </span>
                        <span className="text-[11px] text-text-muted">
                          Suppress notification chimes and popups within the selected window.
                        </span>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={notifPrefs.quietHoursEnabled}
                      onChange={(val) => updateNotifPref('quietHoursEnabled', val)}
                      ariaLabel="Enable quiet hours"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4 max-w-sm">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-medium text-text-secondary">
                        Start Time
                      </label>
                      <input
                        type="time"
                        disabled={!notifPrefs.quietHoursEnabled}
                        value={notifPrefs.quietHoursStart}
                        onChange={(e) => updateNotifPref('quietHoursStart', e.target.value)}
                        className="h-9 px-3 rounded-lg bg-surface border border-border text-xs text-text-primary tabular-nums disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-copper-500/25 focus:border-copper-600"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-medium text-text-secondary">End Time</label>
                      <input
                        type="time"
                        disabled={!notifPrefs.quietHoursEnabled}
                        value={notifPrefs.quietHoursEnd}
                        onChange={(e) => updateNotifPref('quietHoursEnd', e.target.value)}
                        className="h-9 px-3 rounded-lg bg-surface border border-border text-xs text-text-primary tabular-nums disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-copper-500/25 focus:border-copper-600"
                      />
                    </div>
                  </div>
                </div>
              </SectionCard>
            </>
          )}

          {/* ============================================================== */}
          {/* 5. WORKFLOW & DEFAULTS                                         */}
          {/* ============================================================== */}
          {activeTab === 'workflow' && (
            <>
              <SectionCard
                title="Navigation & Default Views"
                description="Choose your starting workspace page and preferred list presentations."
              >
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Default Landing Page
                      </span>
                      <span className="text-[11px] text-text-muted">
                        First view shown after signing in to the workspace.
                      </span>
                    </div>
                    <select
                      value={workflowPrefs.landingPage}
                      onChange={(e) => {
                        updateWorkflowPref('landingPage', e.target.value);
                        toast.success('Default landing page updated');
                      }}
                      className="h-9 px-3 rounded-lg bg-surface border border-border text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-copper-500/25 focus:border-copper-600"
                    >
                      {LANDING_PAGES.map((p) => (
                        <option key={p.path} value={p.path}>
                          {p.label} ({p.path})
                        </option>
                      ))}
                    </select>
                  </div>

                  <hr className="border-border" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Default Tasks View
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Initial layout when opening your task queue.
                      </span>
                    </div>
                    <SegmentedControl<ViewMode>
                      value={workflowPrefs.tasksView}
                      onChange={(v) => updateWorkflowPref('tasksView', v)}
                      options={[
                        { id: 'grid', label: 'Grid' },
                        { id: 'table', label: 'Table' },
                      ]}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Default Projects View
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Initial layout when browsing engineering projects.
                      </span>
                    </div>
                    <SegmentedControl<ViewMode>
                      value={workflowPrefs.projectsView}
                      onChange={(v) => updateWorkflowPref('projectsView', v)}
                      options={[
                        { id: 'grid', label: 'Grid' },
                        { id: 'table', label: 'Table' },
                      ]}
                    />
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Schedule & Display Formats"
                description="Configure weekly calendar boundaries, target hours, and timestamp formatting."
              >
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Week Starts On
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Applies to timesheets and weekly workload views.
                      </span>
                    </div>
                    <SegmentedControl<WeekStart>
                      value={workflowPrefs.weekStartsOn}
                      onChange={(v) => updateWorkflowPref('weekStartsOn', v)}
                      options={[
                        { id: 'monday', label: 'Monday' },
                        { id: 'sunday', label: 'Sunday' },
                      ]}
                    />
                  </div>

                  <hr className="border-border" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Daily Work Hour Target
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Reference baseline for daily timesheet utilization (6–12 hrs).
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={6}
                        max={12}
                        step={1}
                        value={workflowPrefs.dailyHours}
                        onChange={(e) => updateWorkflowPref('dailyHours', Number(e.target.value))}
                        className="w-32 accent-amber-600 cursor-pointer"
                      />
                      <span className="px-2.5 py-1 rounded-lg bg-surface-subtle border border-border text-xs font-mono font-semibold text-text-primary tabular-nums min-w-[60px] text-center">
                        {workflowPrefs.dailyHours} hrs
                      </span>
                    </div>
                  </div>

                  <hr className="border-border" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Time Format
                      </span>
                      <span className="text-[11px] text-text-muted tabular-nums">
                        Preview: {formatTimeSample(workflowPrefs.timeFormat, nowSample)}
                      </span>
                    </div>
                    <SegmentedControl<TimeFormat>
                      value={workflowPrefs.timeFormat}
                      onChange={(v) => updateWorkflowPref('timeFormat', v)}
                      options={[
                        { id: '12h', label: '12-hour' },
                        { id: '24h', label: '24-hour' },
                      ]}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Date Format
                      </span>
                      <span className="text-[11px] text-text-muted tabular-nums">
                        Preview: {formatDateSample(workflowPrefs.dateFormat, nowSample)}
                      </span>
                    </div>
                    <select
                      value={workflowPrefs.dateFormat}
                      onChange={(e) =>
                        updateWorkflowPref('dateFormat', e.target.value as DateFormat)
                      }
                      className="h-9 px-3 rounded-lg bg-surface border border-border text-xs font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-copper-500/25 focus:border-copper-600"
                    >
                      <option value="MMM d, yyyy">MMM d, yyyy</option>
                      <option value="dd/MM/yyyy">dd/MM/yyyy</option>
                      <option value="yyyy-MM-dd">yyyy-MM-dd</option>
                    </select>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Keyboard Shortcuts"
                description="Navigate faster across projects, tasks, and commands."
                action={<Keyboard className="w-4 h-4 text-text-muted" />}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SHORTCUTS.map((sc) => (
                    <div
                      key={sc.label}
                      className="px-3.5 py-2.5 rounded-xl bg-surface-subtle border border-border flex items-center justify-between gap-3"
                    >
                      <span className="text-xs text-text-secondary">{sc.label}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {sc.keys.map((k, idx) => (
                          <React.Fragment key={k}>
                            {idx > 0 && <span className="text-[10px] text-text-muted">+</span>}
                            <kbd className="px-1.5 py-0.5 rounded-md bg-surface border border-border-strong text-[10px] font-mono font-semibold text-text-primary shadow-sm">
                              {k}
                            </kbd>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </>
          )}

          {/* ============================================================== */}
          {/* 6. INTEGRATIONS & API                                          */}
          {/* ============================================================== */}
          {activeTab === 'integrations' && (
            <>
              <SectionCard
                title="Connected Workspace Services"
                description="Live infrastructure integrations powering authentication, ingress, and vault storage."
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-surface-subtle/60 border border-border flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center text-blue-600 dark:text-blue-400">
                        <Globe className="w-4 h-4" />
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                        Active
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-text-primary">Google OAuth</h4>
                      <p className="text-[11px] text-text-muted mt-1 leading-relaxed">
                        Identity Services single sign-on with server-side token verification.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-surface-subtle/60 border border-border flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center text-amber-600 dark:text-amber-400">
                        <Layers className="w-4 h-4" />
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                        Connected
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-text-primary">
                        Cloudflare HTTPS Tunnel
                      </h4>
                      <p className="text-[11px] text-text-muted mt-1 leading-relaxed">
                        Zero-trust encrypted edge routing with strict security headers.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-surface-subtle/60 border border-border flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                        <HardDrive className="w-4 h-4" />
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                        Healthy
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-text-primary">
                        PostgreSQL Vault &amp; Backup API
                      </h4>
                      <p className="text-[11px] text-text-muted mt-1 leading-relaxed">
                        Relational store and hardened attachment vault with integrity checks.
                      </p>
                    </div>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Workspace URL"
                description="Share this origin URL with teammates for workspace access and callbacks."
              >
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    type="text"
                    readOnly
                    value={window.location.origin}
                    className="flex-1 h-9 px-3 rounded-lg bg-surface-subtle border border-border text-xs font-mono text-text-primary"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      copiedUrl ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )
                    }
                    onClick={handleCopyWorkspaceUrl}
                  >
                    {copiedUrl ? 'Copied' : 'Copy Workspace URL'}
                  </Button>
                </div>
              </SectionCard>

              <SectionCard
                title="Preferences Sync (JSON)"
                description="Export your local theme, notification, and workflow preferences or import them onto another device."
              >
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                    onClick={handleExportPreferences}
                  >
                    Export Preferences (JSON)
                  </Button>

                  <input
                    type="file"
                    ref={importInputRef}
                    accept="application/json,.json"
                    onChange={handleImportPreferences}
                    className="hidden"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<FileUp className="w-3.5 h-3.5" />}
                    onClick={() => importInputRef.current?.click()}
                  >
                    Import Preferences (JSON)
                  </Button>
                </div>
                <p className="text-[11px] text-text-muted mt-3">
                  Authentication tokens are automatically excluded from exported JSON files for security.
                </p>
              </SectionCard>
            </>
          )}

          {/* ============================================================== */}
          {/* 7. DATA & RESET                                                */}
          {/* ============================================================== */}
          {activeTab === 'data' && (
            <>
              <SectionCard
                title="Local Cache & Reset Actions"
                description="Manage cached server data and local browser preferences safely."
              >
                <div className="divide-y divide-border">
                  <div className="py-4 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Refresh Workspace Data Cache
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Invalidates cached queries so projects, tasks, and metrics refetch from the server.
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                      isLoading={isRefreshingCache}
                      onClick={handleRefreshWorkspaceCache}
                    >
                      Refresh Cache
                    </Button>
                  </div>

                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Export All Local Preferences
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Download a portable JSON snapshot of your current UI settings.
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Download className="w-3.5 h-3.5" />}
                      onClick={handleExportPreferences}
                    >
                      Export JSON
                    </Button>
                  </div>

                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Clear Local Day Plan Notes
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Removes locally stored Day Plan scratchpad entries from this browser.
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Trash2 className="w-3.5 h-3.5 text-amber-600" />}
                      onClick={handleClearDayPlan}
                    >
                      Clear Day Plan
                    </Button>
                  </div>

                  <div className="py-4 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Clear UI Preferences Cache
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Resets theme, accent, card style, density, font scale, and workflow defaults.
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<RotateCcw className="w-3.5 h-3.5 text-rose-600" />}
                      onClick={handleClearUiCache}
                    >
                      Reset Preferences
                    </Button>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Database Backups & System Controls"
                description="Server-level PostgreSQL backups, storage quotas, and system health diagnostics."
              >
                {isAdmin ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-copper-50/50 border border-copper-200/70 dark:border-copper-500/30">
                    <div>
                      <span className="text-xs font-semibold text-text-primary block">
                        Admin System Console
                      </span>
                      <span className="text-[11px] text-text-secondary mt-0.5 block">
                        Open System Management to run or inspect database backups and disk usage.
                      </span>
                    </div>
                    <Link
                      to="/admin/system"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-copper-600 hover:bg-copper-700 text-white text-xs font-medium transition-colors shrink-0"
                    >
                      <span>Open System Console</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 text-xs text-text-muted">
                    <ExternalLink className="w-4 h-4 shrink-0" />
                    <span>Database backups are managed by workspace Administrators.</span>
                  </div>
                )}
              </SectionCard>
            </>
          )}

          {/* ============================================================== */}
          {/* 8. AUTOMATION (ADMIN ONLY)                                     */}
          {/* ============================================================== */}
          {isAdmin && activeTab === 'automation' && (
            <>
              <SectionCard
                title="Automated Engineering Email Cadence"
                description="Background scheduler runs Monday through Friday to keep deliverables on schedule."
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <Sun className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                          <h4 className="font-semibold text-xs text-text-primary">
                            Morning Kickoff
                          </h4>
                        </div>
                        <span className="text-[10px] font-mono text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded bg-amber-100/80 dark:bg-amber-950/60 tabular-nums">
                          8:30 – 9:30 AM
                        </span>
                      </div>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        Dispatches an automated morning summary to active engineers listing top pending tasks and prompting roadblock checks.
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Send className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
                      isLoading={isTriggeringMorning}
                      onClick={handleTriggerMorning}
                    >
                      Trigger Morning Broadcast
                    </Button>
                  </div>

                  <div className="p-5 rounded-xl border border-orange-200/80 dark:border-orange-800/50 bg-orange-50/50 dark:bg-orange-950/20 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <Sunset className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
                          <h4 className="font-semibold text-xs text-text-primary">
                            Evening Wrap-Up &amp; Escalation
                          </h4>
                        </div>
                        <span className="text-[10px] font-mono text-orange-700 dark:text-orange-300 px-2 py-0.5 rounded bg-orange-100/80 dark:bg-orange-950/60 tabular-nums">
                          4:00 – 5:30 PM
                        </span>
                      </div>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        Reminds engineers to push Git commits and log progress. Escalates inactive overdue tasks to Project Managers in CC.
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Send className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />}
                      isLoading={isTriggeringEvening}
                      onClick={handleTriggerEvening}
                    >
                      Trigger Evening Broadcast
                    </Button>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Outbound SMTP Delivery"
                description="Verify relay connectivity with a live test email to your administrator account."
                action={
                  <span className="text-[10px] font-mono uppercase tracking-wider font-semibold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50">
                    Production Active
                  </span>
                }
              >
                <div className="flex flex-col gap-4">
                  <div className="bg-surface-subtle p-3.5 rounded-xl border border-border font-mono text-xs text-text-primary grid grid-cols-1 sm:grid-cols-2 gap-2.5 tabular-nums">
                    <div>
                      <span className="text-text-muted">Host:</span> smtp.gmail.com:587
                    </div>
                    <div>
                      <span className="text-text-muted">Encryption:</span> STARTTLS Enabled
                    </div>
                    <div>
                      <span className="text-text-muted">Recipient:</span>{' '}
                      {user?.email || 'Current Admin'}
                    </div>
                    <div className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Configured &amp; Ready</span>
                    </div>
                  </div>
                  <div>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Send className="w-3.5 h-3.5" />}
                      isLoading={isTestingEmail}
                      onClick={handleSendTestEmail}
                    >
                      Send Live Test Email
                    </Button>
                  </div>
                </div>
              </SectionCard>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
