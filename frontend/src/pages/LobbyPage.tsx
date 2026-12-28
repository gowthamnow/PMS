import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Logo } from '../components/ui/Logo';
import { Button } from '../components/ui/Button';
import { api } from '../lib/api';
import { TOKEN_STORAGE_KEY } from '../lib/auth';
import {
  Clock,
  CheckCircle2,
  RefreshCw,
  Mail,
  LogOut,
} from 'lucide-react';
import toast from 'react-hot-toast';

export const LobbyPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const emailParam = searchParams.get('email') || sessionStorage.getItem('pending_lobby_email') || '';
  const [email] = useState<string>(emailParam);

  const [userInfo, setUserInfo] = useState<{
    full_name?: string;
    avatar_url?: string;
    created_at?: string;
  } | null>(null);

  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [isApproved, setIsApproved] = useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date>(new Date());

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Check approval status
  const checkStatus = useCallback(
    async (isManual = false) => {
      if (!email) return;
      if (isManual) setIsChecking(true);
      try {
        const lobbyToken = sessionStorage.getItem('pms_lobby_token');
        const res = await api.auth.getLobbyStatus(email, lobbyToken);
        setLastCheckedAt(new Date());

        if (res.full_name || res.avatar_url) {
          setUserInfo({
            full_name: res.full_name,
            avatar_url: res.avatar_url,
            created_at: res.created_at,
          });
        }

        if (res.approved && res.access_token) {
          setIsApproved(true);
          localStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
          sessionStorage.removeItem('pending_lobby_email');
          sessionStorage.removeItem('pms_lobby_token');
          toast.success('Access approved. Entering workspace...', { duration: 4000 });
          setTimeout(() => {
            navigate('/dashboard', { replace: true });
            window.location.reload();
          }, 1500);
        } else if (res.approved) {
          setIsApproved(true);
          sessionStorage.removeItem('pending_lobby_email');
          sessionStorage.removeItem('pms_lobby_token');
          toast.success('Access approved. Please sign in to enter your workspace.', {
            duration: 4000,
          });
          setTimeout(() => {
            navigate('/login', { replace: true });
          }, 1500);
        } else if (isManual) {
          toast('Still pending administrator approval. Checked just now.', {
            style: { background: '#1E293B', color: '#F8FAFC', fontSize: '12px' },
          });
        }
      } catch (err) {
        console.warn('Lobby status check error:', err);
      } finally {
        if (isManual) setIsChecking(false);
      }
    },
    [email, navigate]
  );

  // Initial check & interval polling every 4 seconds
  useEffect(() => {
    if (!email) {
      navigate('/login', { replace: true });
      return;
    }
    sessionStorage.setItem('pending_lobby_email', email);
    checkStatus(false);

    pollingRef.current = setInterval(() => {
      checkStatus(false);
    }, 4000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [email, checkStatus, navigate]);

  // Elapsed timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const cd = setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(cd);
  }, [resendCooldown]);

  const handleResendAlert = async () => {
    if (resendCooldown > 0 || isResending) return;
    setIsResending(true);
    try {
      await api.auth.resendLobbyAlert(email);
      toast.success('Priority alert resent to the Workspace Administrator');
      setResendCooldown(60);
    } catch {
      toast.error('Failed to dispatch alert. Please try again shortly.');
    } finally {
      setIsResending(false);
    }
  };

  const formatElapsed = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 selection:bg-copper-500 selection:text-white">
      {/* Top Bar */}
      <div className="max-w-4xl w-full mx-auto flex items-center justify-between py-4 border-b border-slate-800/80">
        <Logo size="md" showText={true} />
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
          </span>
          <span className="text-[11px] font-mono font-medium text-amber-400 uppercase tracking-wider">
            Waiting Lobby
          </span>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-xl w-full mx-auto my-8">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 flex flex-col gap-6 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-copper-600/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

          {isApproved ? (
            <div className="bg-emerald-950/60 border border-emerald-500/40 rounded-xl p-6 text-center flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-emerald-300">Access Approved</h2>
              <p className="text-xs text-emerald-200/80 max-w-sm leading-relaxed">
                The administrator granted your workspace authorization. Redirecting to the PMS dashboard...
              </p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex flex-col items-center text-center gap-2">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-1">
                  <Clock className="w-6 h-6 animate-pulse" />
                </div>
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                  Awaiting Administrator Approval
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed">
                  Your Google identity is verified. A Workspace Administrator has been notified to activate your account.
                </p>
              </div>

              {/* User Profile Snippet */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {userInfo?.avatar_url ? (
                    <img
                      src={userInfo.avatar_url}
                      alt={userInfo.full_name || email}
                      className="w-10 h-10 rounded-full border border-slate-700 object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-copper-600/20 border border-copper-500/30 text-copper-400 font-semibold flex items-center justify-center text-sm font-mono shrink-0">
                      {(userInfo?.full_name || email).slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {userInfo?.full_name || 'Verified Google Account'}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 truncate">{email}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 bg-amber-950/50 border border-amber-500/30 px-2 py-0.5 rounded-md">
                    Pending
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 mt-1 tabular-nums">
                    Elapsed {formatElapsed(elapsedSeconds)}
                  </span>
                </div>
              </div>

              {/* Real-time Checklist */}
              <div className="flex flex-col gap-3 bg-slate-950/40 border border-slate-800/80 rounded-xl p-4 text-xs">
                <div className="flex items-center gap-3 text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Google Identity Verification Complete</span>
                </div>
                <div className="flex items-center gap-3 text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="flex flex-col">
                    <span>Administrator Alert Dispatched</span>
                    <span className="text-[11px] text-slate-500">
                      Notification sent to workspace administrator
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-amber-300">
                  <RefreshCw className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
                  <div className="flex flex-col">
                    <span className="font-medium">Polling Approval Status</span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      Checking every 4s · Last check {lastCheckedAt.toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                Keep this tab open. Once your administrator approves access in the Admin panel, this page will unlock automatically.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full sm:flex-1"
                  onClick={() => checkStatus(true)}
                  isLoading={isChecking}
                  leftIcon={<RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />}
                >
                  Check Status Now
                </Button>

                <Button
                  variant="secondary"
                  size="md"
                  className="w-full sm:flex-1 tabular-nums"
                  onClick={handleResendAlert}
                  disabled={resendCooldown > 0 || isResending}
                  isLoading={isResending}
                  leftIcon={<Mail className="w-4 h-4" />}
                >
                  {resendCooldown > 0 ? `Resend Alert (${resendCooldown}s)` : 'Notify Admin Again'}
                </Button>
              </div>
            </>
          )}

          {/* Footer Back Button */}
          <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem('pending_lobby_email');
                sessionStorage.removeItem('pms_lobby_token');
                navigate('/login');
              }}
              className="flex items-center gap-1.5 hover:text-slate-300 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Use different account</span>
            </button>
            <span className="font-mono text-[10px] tabular-nums">Auto-refresh: 4s</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-4xl w-full mx-auto text-center py-3 text-[11px] font-mono text-slate-600">
        Engineering PMS · Hardware, Firmware &amp; PCB Workspace · Zero Trust Identity
      </div>
    </div>
  );
};

export default LobbyPage;
