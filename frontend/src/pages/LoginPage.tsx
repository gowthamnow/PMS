import React, { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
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

  const googleBtnContainerRef = useRef<HTMLDivElement>(null);
  const from = (location.state as any)?.from?.pathname || '/dashboard';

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
            theme: 'outline',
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
  }, [googleClientId]);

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
    <div className="min-h-screen w-full bg-background flex">
      {/* Left Brand Panel (Desktop) */}
      <div className="hidden lg:flex lg:w-[46%] xl:w-[44%] bg-slate-950 text-white flex-col justify-between p-12 relative overflow-hidden border-r border-slate-800/80">
        {/* Subtle technical dot grid */}
        <div
          className="absolute inset-0 opacity-[0.12] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #94A3B8 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-copper-600/15 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-copper-600 flex items-center justify-center">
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
            <span className="text-sm font-semibold tracking-tight text-white">
              Engineering <span className="text-amber-400">PMS</span>
            </span>
          </div>
        </div>

        <div className="relative z-10 max-w-md">
          <h1 className="text-3xl font-semibold tracking-tight text-white leading-tight">
            Built for teams shipping real hardware &amp; firmware.
          </h1>
          <p className="text-sm text-slate-400 mt-4 leading-relaxed">
            A unified operational workspace for project tracking, schematic vaults, engineering tasks, and team cadence.
          </p>

          <div className="mt-10 flex flex-col gap-5">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="text-[13px] font-semibold text-slate-100">{item.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Role-based access control &middot; Audit logged workspace</span>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-[380px] flex flex-col">
          {/* Mobile Brand */}
          <div className="lg:hidden mb-8">
            <Logo size="md" showText={true} />
          </div>

          <div className="mb-7">
            <h2 className="text-2xl font-semibold tracking-tight text-text-primary">Sign in</h2>
            <p className="text-[13px] text-text-secondary mt-1">
              Enter your workspace credentials to continue.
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
                  className={`w-full flex justify-center ${isGoogleLoading ? 'opacity-60 pointer-events-none' : ''}`}
                />
              </div>
              <div className="relative flex items-center justify-center mb-5">
                <div className="border-t border-border w-full" />
                <span className="bg-background px-3 text-[11px] text-text-muted uppercase tracking-wider whitespace-nowrap">
                  or continue with email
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
              Sign in
            </Button>
          </form>

          <p className="mt-8 text-[11px] text-text-muted text-center leading-relaxed">
            Access is restricted to authorized team members. Contact your workspace administrator if you need an account.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
