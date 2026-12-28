import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Tabs, TabItem } from '../components/ui/Tabs';
import { Avatar } from '../components/ui/Avatar';
import {
  User,
  Key,
  Palette,
  Check,
  Sun,
  Moon,
  Bell,
  Upload,
  Cpu,
  LayoutGrid,
  Sunset,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { applyThemeConfig } from '../main';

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

const ACCENT_COLORS = [
  { id: 'copper', name: 'Amber Copper', swatch: 'bg-amber-600' },
  { id: 'emerald', name: 'Emerald PCB', swatch: 'bg-emerald-600' },
  { id: 'blue', name: 'Firmware Blue', swatch: 'bg-blue-600' },
  { id: 'violet', name: 'Digital Violet', swatch: 'bg-violet-600' },
  { id: 'rose', name: 'Telemetry Rose', swatch: 'bg-rose-600' },
];

export const SettingsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') || 'appearance';
  const isAdmin = user?.role === 'ADMIN';
  const activeTab = !isAdmin && rawTab === 'automation' ? 'appearance' : rawTab;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isTestingEmail, setIsTestingEmail] = useState(false);
  const [isTriggeringMorning, setIsTriggeringMorning] = useState(false);
  const [isTriggeringEvening, setIsTriggeringEvening] = useState(false);

  // Theme states (persisted in localStorage)
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('pms_theme_mode') as 'light' | 'dark') || 'light';
  });
  const [accentColor, setAccentColor] = useState<string>(() => {
    return localStorage.getItem('pms_accent_color') || 'copper';
  });
  const [cardStyle, setCardStyle] = useState<'3d' | 'flat'>(() => {
    return (localStorage.getItem('pms_card_style') as '3d' | 'flat') || '3d';
  });

  const handleApplyTheme = (mode: 'light' | 'dark') => {
    setThemeMode(mode);
    localStorage.setItem('pms_theme_mode', mode);
    applyThemeConfig(mode, accentColor);
    toast.success(`Theme switched to ${mode.toUpperCase()} mode`);
  };

  const handleApplyAccent = (id: string) => {
    setAccentColor(id);
    localStorage.setItem('pms_accent_color', id);
    applyThemeConfig(themeMode, id);
    toast.success(`Accent color set to ${id}`);
  };

  const handleApplyCardStyle = (style: '3d' | 'flat') => {
    setCardStyle(style);
    localStorage.setItem('pms_card_style', style);
    window.dispatchEvent(new Event('pms_style_change'));
    toast.success(
      `Project card presentation set to ${style === '3d' ? 'Elevation Cards' : 'Minimalist Flat'}`
    );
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

  // Avatar Photo Upload Handler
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

  // Profile Form
  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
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

  // Password Form
  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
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

  const onProfileSubmit = async (data: ProfileFormData) => {
    try {
      await api.auth.updateProfile(data);
      await refreshUser();
      toast.success('Profile updated successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to update profile');
    }
  };

  const onPasswordSubmit = async (data: PasswordFormData) => {
    try {
      await api.auth.changePassword(data.old_password, data.new_password);
      resetPasswordForm();
      toast.success('Password changed successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to change password');
    }
  };

  // Trigger test reminders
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

  const tabs: TabItem[] = [
    { id: 'appearance', label: 'Appearance & Themes', icon: <Palette className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile & Avatar', icon: <User className="w-4 h-4" /> },
    { id: 'password', label: 'Security & Password', icon: <Key className="w-4 h-4" /> },
    ...(isAdmin
      ? [{ id: 'automation', label: 'Email Automation', icon: <Bell className="w-4 h-4" /> }]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="pb-4 border-b border-border">
        <h1 className="text-2xl font-semibold text-text-primary tracking-tight">
          System &amp; Workspace Settings
        </h1>
        <p className="text-xs text-text-secondary mt-1">
          {isAdmin
            ? 'Customize themes, profile photos, passwords, email automation schedules, and delay notifications.'
            : 'Customize themes, profile photos, and account security credentials.'}
        </p>
      </div>

      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(tabId) => setSearchParams({ tab: tabId })}
      />

      {/* 1. APPEARANCE & THEMES */}
      {activeTab === 'appearance' && (
        <div className="flex flex-col gap-6 bg-surface p-6 rounded-xl border border-border shadow-card">
          {/* Light / Dark Mode */}
          <div>
            <h3 className="font-semibold text-sm text-text-primary mb-1">Color Theme Mode</h3>
            <p className="text-xs text-text-secondary mb-4">
              Choose between high-clarity technical light mode or obsidian dark mode.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
              {/* Light Mode Preview Card */}
              <button
                type="button"
                onClick={() => handleApplyTheme('light')}
                className={`group p-3.5 rounded-xl border text-left transition-all flex flex-col gap-3 ${
                  themeMode === 'light'
                    ? 'border-copper-600 bg-copper-50/60 ring-2 ring-copper-500/20 shadow-card'
                    : 'border-border hover:border-border-strong bg-surface hover:bg-surface-hover/50'
                }`}
              >
                <div className="w-full h-20 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex shadow-subtle">
                  <div className="w-10 bg-white border-r border-slate-200 p-1.5 flex flex-col gap-1">
                    <div className="h-1.5 w-full rounded bg-amber-500/80" />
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
                      <span className="font-semibold text-xs text-text-primary block">
                        Light Mode
                      </span>
                      <span className="text-[11px] text-text-muted">Engineering Slate</span>
                    </div>
                  </div>
                  {themeMode === 'light' && (
                    <span className="w-5 h-5 rounded-full bg-copper-600 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </button>

              {/* Dark Mode Preview Card */}
              <button
                type="button"
                onClick={() => handleApplyTheme('dark')}
                className={`group p-3.5 rounded-xl border text-left transition-all flex flex-col gap-3 ${
                  themeMode === 'dark'
                    ? 'border-copper-600 bg-copper-50/60 ring-2 ring-copper-500/20 shadow-card'
                    : 'border-border hover:border-border-strong bg-surface hover:bg-surface-hover/50'
                }`}
              >
                <div className="w-full h-20 rounded-lg border border-slate-800 bg-slate-950 overflow-hidden flex shadow-subtle">
                  <div className="w-10 bg-slate-900 border-r border-slate-800 p-1.5 flex flex-col gap-1">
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
                      <span className="font-semibold text-xs text-text-primary block">
                        Dark Mode
                      </span>
                      <span className="text-[11px] text-text-muted">Obsidian Graphite</span>
                    </div>
                  </div>
                  {themeMode === 'dark' && (
                    <span className="w-5 h-5 rounded-full bg-copper-600 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </button>
            </div>
          </div>

          <hr className="border-border" />

          {/* Accent Color Palette */}
          <div>
            <h3 className="font-semibold text-sm text-text-primary mb-1">Brand &amp; Accent Color</h3>
            <p className="text-xs text-text-secondary mb-4">
              Select the primary accent color used for badges, buttons, and active indicators.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleApplyAccent(c.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2 rounded-lg border transition-all text-xs font-medium ${
                    accentColor === c.id
                      ? 'border-copper-600 bg-copper-50 text-text-primary ring-2 ring-copper-500/20'
                      : 'border-border hover:border-border-strong text-text-secondary bg-surface hover:bg-surface-hover'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${c.swatch}`} />
                  <span>{c.name}</span>
                  {accentColor === c.id && <Check className="w-3.5 h-3.5 text-copper-600" />}
                </button>
              ))}
            </div>
          </div>

          <hr className="border-border" />

          {/* Project Card Visuals */}
          <div>
            <h3 className="font-semibold text-sm text-text-primary mb-1">Project Card Presentation</h3>
            <p className="text-xs text-text-secondary mb-4">
              Customize how project cards appear on the Projects page.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
              <button
                type="button"
                onClick={() => handleApplyCardStyle('3d')}
                className={`p-4 rounded-xl border flex items-center justify-between text-left transition-all ${
                  cardStyle === '3d'
                    ? 'border-copper-600 bg-copper-50 text-text-primary ring-2 ring-copper-500/20'
                    : 'border-border hover:border-border-strong text-text-secondary bg-surface-subtle/40 hover:bg-surface-hover'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-copper-50 border border-copper-200/60 dark:border-copper-500/30 flex items-center justify-center text-copper-700">
                    <LayoutGrid className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-semibold text-xs text-text-primary block">
                      Elevation Cards
                    </span>
                    <span className="text-[11px] text-text-muted">Top Status Accent</span>
                  </div>
                </div>
                {cardStyle === '3d' && <Check className="w-4 h-4 text-copper-600" />}
              </button>

              <button
                type="button"
                onClick={() => handleApplyCardStyle('flat')}
                className={`p-4 rounded-xl border flex items-center justify-between text-left transition-all ${
                  cardStyle === 'flat'
                    ? 'border-copper-600 bg-copper-50 text-text-primary ring-2 ring-copper-500/20'
                    : 'border-border hover:border-border-strong text-text-secondary bg-surface-subtle/40 hover:bg-surface-hover'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-subtle border border-border flex items-center justify-center text-text-secondary">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-semibold text-xs text-text-primary block">
                      Minimalist Flat
                    </span>
                    <span className="text-[11px] text-text-muted">Clean Border Only</span>
                  </div>
                </div>
                {cardStyle === 'flat' && <Check className="w-4 h-4 text-copper-600" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. PROFILE & AVATAR */}
      {activeTab === 'profile' && (
        <div className="flex flex-col gap-6 bg-surface p-6 rounded-xl border border-border shadow-card">
          {/* Avatar Photo Section */}
          <div>
            <h3 className="font-semibold text-sm text-text-primary mb-1">Profile Picture</h3>
            <p className="text-xs text-text-secondary mb-4">
              Upload a profile picture (JPG, PNG, WEBP) displayed across the workspace and comments.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <Avatar
                name={user?.full_name || user?.username || 'User'}
                src={user?.avatar_url}
                size="xl"
                className="w-16 h-16 text-lg border-2 border-copper-600/40 shadow-subtle"
              />

              <div className="flex flex-col gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handlePhotoUpload}
                  accept="image/png, image/jpeg, image/webp, image/gif"
                  className="hidden"
                />
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Upload className="w-3.5 h-3.5" />}
                  isLoading={isUploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload New Photo
                </Button>
                <span className="text-[11px] text-text-muted">Max file size: 5 MB (JPG, PNG, WEBP)</span>
              </div>
            </div>
          </div>

          <hr className="border-border" />

          {/* Profile Details Form */}
          <form onSubmit={handleSubmitProfile(onProfileSubmit)} className="flex flex-col gap-4 max-w-md">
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

            <div className="pt-2">
              <Button type="submit" variant="primary" size="sm" isLoading={isSubmittingProfile}>
                Save Profile Changes
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* 3. SECURITY & PASSWORD */}
      {activeTab === 'password' && (
        <div className="bg-surface p-6 rounded-xl border border-border shadow-card">
          <h3 className="font-semibold text-sm text-text-primary mb-1">Update Password</h3>
          <p className="text-xs text-text-secondary mb-5">
            Ensure your account is protected with a strong password (minimum 8 characters).
          </p>
          <form onSubmit={handleSubmitPassword(onPasswordSubmit)} className="flex flex-col gap-4 max-w-md">
            <Input
              label="Current Password"
              {...registerPassword('old_password')}
              type="password"
              placeholder="Enter current password"
              error={passwordErrors.old_password?.message}
            />

            <Input
              label="New Password"
              {...registerPassword('new_password')}
              type="password"
              placeholder="Minimum 8 characters"
              error={passwordErrors.new_password?.message}
            />

            <Input
              label="Confirm New Password"
              {...registerPassword('confirm_password')}
              type="password"
              placeholder="Re-enter new password"
              error={passwordErrors.confirm_password?.message}
            />

            <div className="pt-2">
              <Button type="submit" variant="primary" size="sm" isLoading={isSubmittingPassword}>
                Update Password
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* 4. EMAIL AUTOMATION (ADMIN ONLY) */}
      {isAdmin && activeTab === 'automation' && (
        <div className="flex flex-col gap-6 bg-surface p-6 rounded-xl border border-border shadow-card">
          <div>
            <h3 className="font-semibold text-sm text-text-primary mb-1">
              Automated Engineering Email Cadence
            </h3>
            <p className="text-xs text-text-secondary">
              Background scheduler runs Monday through Friday to keep engineering deliverables on track.
            </p>
          </div>

          {/* Schedule Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Sun className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <h4 className="font-semibold text-xs text-text-primary">
                    Morning Day Plan (8:30 – 9:30 AM)
                  </h4>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Sends an automated morning summary to active engineers listing top pending tasks and prompting roadblock checks.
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

            <div className="p-4 rounded-xl border border-orange-200/80 dark:border-orange-800/50 bg-orange-50/50 dark:bg-orange-950/20 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Sunset className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
                  <h4 className="font-semibold text-xs text-text-primary">
                    Evening Push &amp; Escalation (4:00 – 5:30 PM)
                  </h4>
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

          <hr className="border-border" />

          {/* SMTP Status Card */}
          <div className="p-5 rounded-xl border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/50 dark:bg-emerald-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 text-text-primary">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h4 className="font-semibold text-sm">Outbound SMTP Delivery</h4>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider font-semibold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50">
                Production Active
              </span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed mb-3">
              Automated notifications and daily engineering summaries are routed through the server-configured SMTP relay using TLS encryption.
            </p>

            <div className="bg-surface p-3 rounded-lg border border-border font-mono text-xs text-text-primary grid grid-cols-1 sm:grid-cols-2 gap-2 tabular-nums">
              <div>
                <span className="text-text-muted">Host:</span> smtp.gmail.com:587
              </div>
              <div>
                <span className="text-text-muted">Encryption:</span> STARTTLS Enabled
              </div>
              <div>
                <span className="text-text-muted">Recipient Check:</span>{' '}
                {user?.email || 'Current Admin'}
              </div>
              <div>
                <span className="text-text-muted">Status:</span> Configured &amp; Ready
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Send className="w-3.5 h-3.5" />}
                isLoading={isTestingEmail}
                onClick={handleSendTestEmail}
              >
                Send Test Email
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
