import React, { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { applyThemeConfig } from '../main';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import {
  AlertCircle,
  Lock,
  Mail,
  ShieldCheck,
  GitBranch,
  Layers,
  Clock,
  ArrowRight,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';

declare global {
  interface Window {
    google?: any;
  }
}

const loginSchema = z.object({
  email: z.string().min(1, 'Username or email is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

const HIGHLIGHTS = [
  {
    icon: Layers,
    title: 'Hardware & Firmware Delivery',
    desc: 'Track PCB revisions, schematic reviews, bring-up checklists, and sprints in one place.',
  },
  {
    icon: GitBranch,
    title: 'Traceable Engineering Vault',
    desc: 'Centralized project documentation, BOMs, datasheets, and versioned deliverables.',
  },
  {
    icon: Clock,
    title: 'Timesheets & Operational Insights',
    desc: 'Monitor team workload, sprint progress, and automated cadence reminders.',
  },
];

export const LoginPage: React.FC = () => {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [authError, setAuthError] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState<string>('');
  const [hasGoogleConfig, setHasGoogleConfig] = useState<boolean>(false);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

  const googleBtnContainerRef = useRef<HTMLDivElement>(null);
  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const toggleTheme = () => {
    const nextMode = isDark ? 'light' : 'dark';
    setIsDark(!isDark);
    localStorage.setItem('pms_theme_mode', nextMode);
    applyThemeConfig(nextMode);
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const config = await api.auth.getGoogleConfig();
        if (config?.client_id) {
          setGoogleClientId(config.client_id);
          setHasGoogleConfig(true);
        }
      } catch {
        // Silent fallback to password auth when Google OAuth isn't configured
      }
    };
    fetchConfig();
  }, []);

  useEffect(() => {
    if (!googleClientId) return;

    const initGoogle = () => {
      if (window.google?.accounts?.id && googleBtnContainerRef.current) {
        try {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: async (response: any) => {
              if (response?.credential) {
                await processGoogleAuth({ credential: response.credential });
              }
            },
            auto_select: false,
          });
          googleBtnContainerRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(googleBtnContainerRef.current, {
            theme: isDark ? 'filled_black' : 'outline',
            size: 'large',
            width: 340,
            text: 'continue_with',
            shape: 'rectangular',
          });
        } catch (err) {
          console.error('Google Identity init error:', err);
        }
      }
    };

    if (window.google?.accounts?.id) {
      initGoogle();
    } else {
      const interval = setInterval(() => {
        if (window.google?.accounts?.id) {
          initGoogle();
          clearInterval(interval);
        }
      }, 300);
      return () => clearInterval(interval);
    }
  }, [googleClientId, isDark]);

  const onSubmit = async (data: LoginFormData) => {
    setAuthError(null);
    try {
      await login(data.email.trim(), data.password);
      navigate(from, { replace: true });
    } catch (err: any) {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Invalid credentials. Please check your username/email and password.';
      setAuthError(msg);
    }
  };

  const processGoogleAuth = async (payload: { credential: string }) => {
    setAuthError(null);
    setIsGoogleLoading(true);
    try {
      const res: any = await loginWithGoogle(payload);
      if (res?.status === 'pending_approval' || !res?.approved) {
        const email = res?.email || '';
        sessionStorage.setItem('pending_lobby_email', email);
        toast('Account pending administrator approval.');
        navigate(`/lobby?email=${encodeURIComponent(email)}`, { replace: true });
        return;
      }
      toast.success('Signed in successfully');
      navigate(from, { replace: true });
    } catch (err: any) {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Google authentication failed.';
      setAuthError(msg);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background flex relative overflow-hidden">
      {/* Left Brand Panel (Desktop) */}
      <div className="hidden lg:flex lg:w-[48%] xl:w-[46%] bg-[#060911] text-white flex-col justify-between p-12 relative overflow-hidden border-r border-white/[0.08]">
        {/* Technical dot grid */}
        <div
          className="absolute inset-0 opacity-[0.14] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #94A3B8 1px, transparent 0)',
            backgroundSize: '26px 26px',
          }}
        />

        {/* Subtle geometric circuit-trace SVG mesh */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.09] pointer-events-none"
          viewBox="0 0 600 800"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <path d="M-20 140 H160 L210 190 H380 L430 140 H620" stroke="#F59E0B" strokeWidth="1" />
          <path d="M-20 260 H110 L150 220 H290 L350 280 H620" stroke="#60A5FA" strokeWidth="1" />
          <path d="M80 800 V580 L140 520 V380 L210 310 V-20" stroke="#94A3B8" strokeWidth="1" />
          <path d="M460 800 V620 L400 560 V420 L460 360 V-20" stroke="#F59E0B" strokeWidth="1" />
          <circle cx="160" cy="140" r="3" fill="#F59E0B" />
          <circle cx="380" cy="140" r="3" fill="#F59E0B" />
          <circle cx="290" cy="220" r="3" fill="#60A5FA" />
          <circle cx="140" cy="520" r="3" fill="#94A3B8" />
          <circle cx="400" cy="560" r="3" fill="#F59E0B" />
        </svg>

        {/* Ambient radial glows */}
        <div
          className="absolute -bottom-36 -left-32 w-[480px] h-[480px] rounded-full blur-[120px] opacity-25 pointer-events-none"
          style={{ background: 'radial-gradient(circle, var(--accent-base) 0%, transparent 70%)' }}
        />
        <div
          className="absolute -top-32 right-0 w-[380px] h-[380px] rounded-full blur-[120px] opacity-20 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #3B82F6 0%, transparent 70%)' }}
        />

        {/* Brand Mark */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-[10px] flex items-center justify-center border border-white/20 shadow-[0_4px_18px_var(--accent-glow),inset_0_1px_0_rgba(255,255,255,0.28)]"
              style={{ background: 'linear-gradient(135deg, var(--accent-base), var(--accent-hover))' }}
            >
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5 text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="6" y="6" width="12" height="12" rx="2" />
                <circle cx="12" cy="12" r="2.2" className="fill-white" />
                <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
              </svg>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-[15px] font-semibold tracking-tight text-white">
                Engineering <span className="text-amber-400 font-bold">PMS</span>
              </span>
              <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-slate-400 mt-1">
                HW &middot; PCB &middot; FW
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.1] text-[10.5px] font-mono text-slate-300 backdrop-blur-sm">
            <Sparkles className="w-3 h-3 text-amber-400" />
            v2.0 Platform
          </span>
        </div>

        {/* Hero Copy + Glass Feature Cards */}
        <div className="relative z-10 max-w-lg">
          <h1 className="text-[34px] xl:text-[38px] font-semibold tracking-tightest text-white leading-[1.12]">
            Built for teams shipping real hardware &amp; firmware.
          </h1>
          <p className="text-[14px] text-slate-400 mt-4 leading-relaxed max-w-md">
            A unified operational workspace for project tracking, schematic vaults, engineering tasks, and team cadence.
          </p>

          <div className="mt-9 flex flex-col gap-3">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:bg-white/[0.05] hover:border-white/[0.12] transition-colors backdrop-blur-sm"
                >
                  <div className="w-8.5 h-8.5 rounded-lg bg-slate-900/90 border border-white/[0.1] flex items-center justify-center shrink-0 mt-0.5 shadow-inner">
                    <Icon className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="text-[13px] font-semibold text-slate-100">{item.title}</h3>
                    <p className="text-[12px] text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Security Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-500 pt-6 border-t border-white/[0.06]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Role-based access control &middot; Audit logged</span>
          </div>
          <span className="font-mono text-[10px] tracking-wider uppercase text-slate-600">
            Enterprise Ready
          </span>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10 relative">
        {/* Ambient right-panel glow */}
        <div
          className="pointer-events-none absolute -top-32 right-0 w-[420px] h-[420px] rounded-full blur-[120px] opacity-[0.07] dark:opacity-[0.12]"
          style={{ background: 'radial-gradient(circle, var(--accent-base) 0%, transparent 70%)' }}
        />

        {/* Quick theme toggle top-right */}
        <button
          type="button"
          onClick={toggleTheme}
          className="absolute top-5 right-5 h-9 w-9 rounded-lg inline-flex items-center justify-center bg-surface border border-border hover:border-border-strong text-text-secondary hover:text-text-primary shadow-subtle transition-all z-10"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle color theme"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        <div className="w-full max-w-[420px] relative z-10">
          {/* Mobile Brand */}
          <div className="lg:hidden mb-8 flex justify-center">
            <Logo size="md" showText={true} />
          </div>

          {/* Elevated Card Surface */}
          <div className="bg-surface border border-border rounded-2xl shadow-elevated p-7 sm:p-8 dark:border-white/[0.08]">
            <div className="mb-6">
              <h2 className="text-[22px] font-semibold tracking-tight text-text-primary">
                Welcome back
              </h2>
              <p className="text-[13px] text-text-secondary mt-1">
                Sign in with your workspace credentials to continue.
              </p>
            </div>

            {authError && (
              <div className="mb-5 p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300 animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {hasGoogleConfig && (
              <>
                <div className="flex flex-col items-center w-full mb-5">
                  <div
                    ref={googleBtnContainerRef}
                    className={`w-full flex justify-center min-h-[42px] overflow-hidden rounded-lg ${
                      isGoogleLoading ? 'opacity-60 pointer-events-none' : ''
                    }`}
                  />
                </div>
                <div className="relative flex items-center justify-center mb-5">
                  <div className="border-t border-border w-full" />
                  <span className="bg-surface px-3 text-[10.5px] font-medium text-text-muted uppercase tracking-[0.1em] whitespace-nowrap">
                    or with email
                  </span>
                  <div className="border-t border-border w-full" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
              <Input
                label="Username or Email"
                type="text"
                placeholder="you@company.com"
                autoComplete="username"
                required
                leftIcon={<Mail className="w-4 h-4" />}
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                label="Password"
                type="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                leftIcon={<Lock className="w-4 h-4" />}
                error={errors.password?.message}
                {...register('password')}
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-2"
                isLoading={isSubmitting}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Sign in to workspace
              </Button>
            </form>
          </div>

          <p className="mt-6 text-[11px] text-text-muted text-center leading-relaxed px-2">
            Access is restricted to authorized team members. Contact your workspace administrator if you need an account.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
