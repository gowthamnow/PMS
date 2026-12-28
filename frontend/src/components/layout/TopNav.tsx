import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import {
  Bell,
  ChevronRight,
  LogOut,
  User as UserIcon,
  ChevronDown,
  Check,
  Building2,
  Layers,
  Settings,
  Menu,
  Sun,
  Moon,
  Search,
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  MessageSquare,
  Users,
  Clock,
  BarChart3,
  UserCog,
  ShieldCheck,
  CornerDownLeft,
  ArrowRight,
  X,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { applyThemeConfig } from '../../main';
import toast from 'react-hot-toast';

export interface TopNavProps {
  isSidebarCollapsed: boolean;
  onOpenMobileMenu?: () => void;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ROUTE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  board: 'Board',
  tasks: 'Tasks',
  messages: 'Messages',
  team: 'Team',
  timesheet: 'Timesheet',
  reports: 'Reports',
  notifications: 'Notifications',
  settings: 'Settings',
  admin: 'Admin',
  users: 'Users & Access',
  system: 'System',
};

interface CommandItem {
  id: string;
  group: 'Pages' | 'Projects' | 'Tasks' | 'Actions';
  label: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
  badge?: string;
}

export const TopNav: React.FC<TopNavProps> = ({ isSidebarCollapsed, onOpenMobileMenu }) => {
  const { user, logout, switchWorkspace } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [workspaceDropdownOpen, setWorkspaceDropdownOpen] = useState(false);
  const workspaceDropdownRef = useRef<HTMLDivElement>(null);
  const [isSwitchingWorkspace, setIsSwitchingWorkspace] = useState(false);

  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const commandInputRef = useRef<HTMLInputElement>(null);

  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

  const [isFullscreen, setIsFullscreen] = useState(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked by browser policy
    }
  };

  const toggleTheme = () => {
    const nextMode = isDark ? 'light' : 'dark';
    setIsDark(!isDark);
    localStorage.setItem('pms_theme_mode', nextMode);
    applyThemeConfig(nextMode);
  };

  const { data: unreadData } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => api.notifications.getUnreadCount(),
    refetchInterval: 30000,
  });

  const { data: workspaces = [] } = useQuery({
    queryKey: ['workspaces'],
    queryFn: () => api.workspaces.getWorkspaces(),
    enabled: user?.role === 'ADMIN',
  });

  // Live search data for Cmd+K palette (only fetched when open)
  const { data: projectsRes } = useQuery({
    queryKey: ['cmdk-projects', commandQuery],
    queryFn: () =>
      api.projects.getProjects({
        page: 1,
        page_size: 6,
        search: commandQuery.trim() || undefined,
      }),
    enabled: commandOpen,
    staleTime: 15000,
  });

  const { data: tasksRes } = useQuery({
    queryKey: ['cmdk-tasks', commandQuery],
    queryFn: () =>
      api.tasks.getTasks({
        page: 1,
        page_size: 6,
        search: commandQuery.trim() || undefined,
      }),
    enabled: commandOpen,
    staleTime: 15000,
  });

  const unreadCount = unreadData?.unread_count ?? unreadData?.count ?? 0;

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (e.key === 'Escape' && commandOpen) {
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandOpen]);

  useEffect(() => {
    if (commandOpen) {
      setCommandQuery('');
      setActiveIndex(0);
      setTimeout(() => commandInputRef.current?.focus(), 20);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [commandOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setDropdownOpen(false);
      }
      if (workspaceDropdownRef.current && !workspaceDropdownRef.current.contains(target)) {
        setWorkspaceDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectWorkspace = async (workspaceId: string | null, workspaceName: string) => {
    if (isSwitchingWorkspace) return;
    setIsSwitchingWorkspace(true);
    try {
      await switchWorkspace(workspaceId);
      await queryClient.invalidateQueries();
      toast.success(`Switched to ${workspaceName}`, { id: 'ws-switch' });
      setWorkspaceDropdownOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to switch workspace');
    } finally {
      setIsSwitchingWorkspace(false);
    }
  };

  // Build command palette items
  const commandItems = useMemo<CommandItem[]>(() => {
    const q = commandQuery.trim().toLowerCase();

    const go = (path: string) => () => {
      setCommandOpen(false);
      navigate(path);
    };

    const pageItems: CommandItem[] = [
      { id: 'pg-dashboard', group: 'Pages', label: 'Dashboard', subtitle: 'Overview & KPIs', icon: LayoutDashboard, onSelect: go('/dashboard') },
      { id: 'pg-projects', group: 'Pages', label: 'Projects', subtitle: 'All engineering projects', icon: FolderKanban, onSelect: go('/projects') },
      { id: 'pg-tasks', group: 'Pages', label: 'Tasks', subtitle: 'Track & manage work items', icon: CheckSquare, onSelect: go('/tasks') },
      { id: 'pg-messages', group: 'Pages', label: 'Messages', subtitle: 'Team conversations', icon: MessageSquare, onSelect: go('/messages') },
      { id: 'pg-team', group: 'Pages', label: 'Team', subtitle: 'Workload & roster', icon: Users, onSelect: go('/team') },
      { id: 'pg-timesheet', group: 'Pages', label: 'Timesheet', subtitle: 'Log & review hours', icon: Clock, onSelect: go('/timesheet') },
      { id: 'pg-reports', group: 'Pages', label: 'Reports', subtitle: 'Analytics & exports', icon: BarChart3, onSelect: go('/reports') },
      { id: 'pg-notifications', group: 'Pages', label: 'Notifications', subtitle: 'Alerts & updates', icon: Bell, onSelect: go('/notifications') },
      { id: 'pg-settings', group: 'Pages', label: 'Settings', subtitle: 'Preferences & theme', icon: Settings, onSelect: go('/settings') },
    ];

    if (user?.role === 'ADMIN') {
      pageItems.push(
        { id: 'pg-admin-users', group: 'Pages', label: 'Users & Access', subtitle: 'Admin console', icon: UserCog, onSelect: go('/admin/users') },
        { id: 'pg-admin-system', group: 'Pages', label: 'System Health', subtitle: 'Admin diagnostics', icon: ShieldCheck, onSelect: go('/admin/system') }
      );
    }

    const filteredPages = q
      ? pageItems.filter(
          (i) =>
            i.label.toLowerCase().includes(q) ||
            (i.subtitle && i.subtitle.toLowerCase().includes(q))
        )
      : pageItems.slice(0, 6);

    const projectItems: CommandItem[] = (projectsRes?.items || []).slice(0, 5).map((p: any) => ({
      id: `proj-${p.id}`,
      group: 'Projects',
      label: p.name,
      subtitle: p.key || p.status || 'Project',
      badge: p.status,
      icon: FolderKanban,
      onSelect: go(`/projects/${p.id}`),
    }));

    const taskItems: CommandItem[] = (tasksRes?.items || []).slice(0, 5).map((t: any) => ({
      id: `task-${t.id}`,
      group: 'Tasks',
      label: t.title,
      subtitle: t.task_key || t.project_name || 'Task',
      badge: t.status,
      icon: CheckSquare,
      onSelect: go(`/tasks/${t.id}`),
    }));

    const actionItems: CommandItem[] = [
      {
        id: 'act-theme',
        group: 'Actions',
        label: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        subtitle: 'Toggle workspace appearance',
        icon: isDark ? Sun : Moon,
        onSelect: () => {
          toggleTheme();
          setCommandOpen(false);
        },
      },
      {
        id: 'act-profile',
        group: 'Actions',
        label: 'Edit Profile & Account',
        subtitle: 'Avatar, name, and password',
        icon: UserIcon,
        onSelect: go('/settings?tab=profile'),
      },
    ];

    const filteredActions = q
      ? actionItems.filter(
          (i) =>
            i.label.toLowerCase().includes(q) ||
            (i.subtitle && i.subtitle.toLowerCase().includes(q))
        )
      : actionItems;

    return [...filteredPages, ...projectItems, ...taskItems, ...filteredActions];
  }, [commandQuery, projectsRes, tasksRes, user?.role, isDark, navigate]);

  useEffect(() => {
    setActiveIndex(0);
  }, [commandQuery, commandItems.length]);

  const handleCommandKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (commandItems.length ? (prev + 1) % commandItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        commandItems.length ? (prev - 1 + commandItems.length) % commandItems.length : 0
      );
    } else if (e.key === 'Enter' && commandItems[activeIndex]) {
      e.preventDefault();
      commandItems[activeIndex].onSelect();
    }
  };

  // Group items for display
  const groupedCommands = useMemo(() => {
    const groups: { name: string; items: { item: CommandItem; flatIndex: number }[] }[] = [];
    commandItems.forEach((item, flatIndex) => {
      let group = groups.find((g) => g.name === item.group);
      if (!group) {
        group = { name: item.group, items: [] };
        groups.push(group);
      }
      group.items.push({ item, flatIndex });
    });
    return groups;
  }, [commandItems]);

  // Format human-readable breadcrumbs (no raw UUIDs)
  const pathParts = location.pathname.split('/').filter(Boolean);
  const breadcrumbItems = pathParts.map((part, index) => {
    const url = `/${pathParts.slice(0, index + 1).join('/')}`;
    const isLast = index === pathParts.length - 1;
    let title = ROUTE_LABELS[part];
    if (!title) {
      if (UUID_REGEX.test(part)) {
        const prev = pathParts[index - 1];
        title = prev === 'projects' ? 'Project Detail' : prev === 'tasks' ? 'Task Detail' : 'Detail';
      } else {
        title = part.charAt(0).toUpperCase() + part.slice(1);
      }
    }
    return { title, url, isLast };
  });

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || '');

  return (
    <>
      <header
        className={`fixed top-0 right-0 z-20 h-[60px] glass-surface border-b border-border/80 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 left-0 ${
          isSidebarCollapsed ? 'lg:left-[68px]' : 'lg:left-[248px]'
        }`}
      >
        {/* Left: Mobile Menu + Breadcrumbs */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[13px] text-text-secondary min-w-0"
          >
            {breadcrumbItems.map((item, idx) => (
              <React.Fragment key={item.url}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-text-muted/70 shrink-0" />}
                {item.isLast ? (
                  <span className="font-semibold text-text-primary tracking-tight truncate">
                    {item.title}
                  </span>
                ) : (
                  <Link
                    to={item.url}
                    className="hover:text-text-primary transition-colors truncate hidden sm:inline"
                  >
                    {item.title}
                  </Link>
                )}
              </React.Fragment>
            ))}
          </nav>
        </div>

        {/* Center/Right: Cmd+K Search Trigger + Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Global Search / Command Palette Trigger */}
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="group flex items-center gap-2 h-8.5 px-2.5 sm:px-3 sm:w-[210px] md:w-[240px] rounded-lg bg-surface-subtle/80 hover:bg-surface border border-border hover:border-border-strong text-xs text-text-muted hover:text-text-secondary transition-all duration-150 shadow-subtle"
            title="Quick search & navigation (Ctrl+K)"
            aria-label="Open quick navigation"
          >
            <Search className="w-3.5 h-3.5 shrink-0 text-text-muted group-hover:text-copper-600 transition-colors" />
            <span className="hidden sm:inline flex-1 text-left truncate">Search or jump to...</span>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-medium text-text-muted bg-surface border border-border rounded shadow-[0_1px_0_rgba(0,0,0,0.05)] leading-none">
              {isMac ? '⌘' : 'Ctrl'} K
            </kbd>
          </button>

          {user?.role === 'ADMIN' ? (
            <div className="relative" ref={workspaceDropdownRef}>
              <button
                type="button"
                onClick={() => setWorkspaceDropdownOpen((prev) => !prev)}
                className="flex items-center gap-2 h-8.5 px-2.5 rounded-lg bg-surface-subtle/80 hover:bg-surface border border-border hover:border-border-strong text-xs font-medium text-text-primary transition-all shadow-subtle"
                title="Switch active workspace"
              >
                <Building2 className="w-3.5 h-3.5 text-copper-600 shrink-0" />
                <span className="hidden md:inline font-medium max-w-[140px] truncate">
                  {user?.workspace_name || 'All Workspaces'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-text-muted transition-transform duration-150 ${
                    workspaceDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {workspaceDropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-surface border border-border rounded-xl shadow-modal py-1 z-50 animate-scale-in">
                  <div className="px-3.5 py-2.5 border-b border-border flex items-center justify-between">
                    <span className="text-xs font-semibold text-text-primary">Workspaces</span>
                    <Link
                      to="/admin/users?tab=workspaces"
                      onClick={() => setWorkspaceDropdownOpen(false)}
                      className="text-[11px] text-copper-600 hover:underline font-medium flex items-center gap-1"
                    >
                      <Settings className="w-3 h-3" />
                      Manage
                    </Link>
                  </div>

                  <div className="py-1 max-h-64 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => handleSelectWorkspace(null, 'All Workspaces')}
                      className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-colors hover:bg-surface-hover ${
                        !user?.workspace_id
                          ? 'bg-copper-50 text-copper-800 dark:text-amber-300 font-semibold'
                          : 'text-text-secondary'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Layers className="w-4 h-4 shrink-0 text-text-muted" />
                        <div className="flex flex-col min-w-0">
                          <span className="truncate">All Workspaces</span>
                          <span className="text-[10px] text-text-muted font-normal">Global view</span>
                        </div>
                      </div>
                      {!user?.workspace_id && <Check className="w-3.5 h-3.5 text-copper-600 shrink-0" />}
                    </button>

                    {workspaces.length > 0 && <div className="my-1 border-t border-border" />}

                    {workspaces.map((ws) => {
                      const isSelected = user?.workspace_id === ws.id;
                      return (
                        <button
                          key={ws.id}
                          type="button"
                          onClick={() => handleSelectWorkspace(ws.id, ws.name)}
                          className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-colors hover:bg-surface-hover ${
                            isSelected
                              ? 'bg-copper-50 text-copper-800 dark:text-amber-300 font-semibold'
                              : 'text-text-secondary'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Building2 className="w-4 h-4 shrink-0 text-copper-600" />
                            <div className="flex flex-col min-w-0">
                              <span className="truncate">{ws.name}</span>
                              <span className="text-[10px] text-text-muted font-normal tabular-nums">
                                {ws.project_count} projects &middot; {ws.member_count} members
                              </span>
                            </div>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-copper-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-1.5 h-8.5 px-2.5 rounded-lg bg-surface-subtle/80 border border-border text-xs text-text-secondary">
              <Building2 className="w-3.5 h-3.5 text-copper-600" />
              <span className="font-medium text-text-primary">
                {user?.workspace_name || 'Engineering'}
              </span>
            </div>
          )}

          {/* Quick Light / Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="h-8.5 w-8.5 inline-flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg border border-transparent hover:border-border transition-all"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle color theme"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400 transition-transform hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 transition-transform hover:-rotate-12" />
            )}
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="hidden sm:inline-flex h-8.5 w-8.5 items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg border border-transparent hover:border-border transition-all"
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          {/* Quick Settings Shortcut */}
          <Link
            to="/settings"
            className="hidden md:inline-flex h-8.5 w-8.5 items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg border border-transparent hover:border-border transition-all"
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </Link>

          {/* Notifications */}
          <Link
            to="/notifications"
            className="relative h-8.5 w-8.5 inline-flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg border border-transparent hover:border-border transition-all"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-[9px] font-bold leading-none tabular-nums shadow-sm ring-2 ring-surface">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>

          {/* Divider */}
          <div className="h-5 w-px bg-border/80 mx-0.5 hidden sm:block" />

          {/* User Profile Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="flex items-center gap-2 p-1 pr-2 rounded-lg hover:bg-surface-hover border border-transparent hover:border-border transition-all"
            >
              <Avatar name={user?.full_name || user?.username || 'U'} src={user?.avatar_url} size="sm" />
              <span className="hidden xl:inline text-xs font-medium text-text-primary max-w-[120px] truncate">
                {user?.full_name || user?.username}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-text-muted hidden xl:block" />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-60 bg-surface border border-border rounded-xl shadow-modal py-1 z-50 animate-scale-in">
                <div className="px-3.5 py-3 border-b border-border bg-surface-subtle/40">
                  <p className="text-xs font-semibold text-text-primary truncate">{user?.full_name}</p>
                  <p className="text-[11px] text-text-muted truncate mt-0.5">{user?.email}</p>
                  <div className="mt-2">
                    <Badge variant="role" value={user?.role} size="sm" dot />
                  </div>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate('/settings?tab=profile');
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-text-secondary hover:bg-surface-hover hover:text-text-primary flex items-center gap-2.5 transition-colors"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-text-muted" />
                    Profile &amp; Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-text-secondary hover:bg-surface-hover hover:text-text-primary flex items-center gap-2.5 transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5 text-text-muted" />
                    Settings
                  </button>
                </div>

                <div className="border-t border-border py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      logout();
                      navigate('/login');
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center gap-2.5 font-medium transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Cmd+K Quick Navigation Command Palette */}
      {commandOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
            role="dialog"
            aria-modal="true"
            aria-label="Quick navigation"
          >
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
              onClick={() => setCommandOpen(false)}
              aria-hidden="true"
            />

            <div className="relative z-10 w-full max-w-[580px] bg-surface border border-border rounded-2xl shadow-modal overflow-hidden animate-scale-in flex flex-col">
              {/* Search Input Row */}
              <div className="flex items-center gap-3 px-4 h-14 border-b border-border bg-surface">
                <Search className="w-4 h-4 text-copper-600 shrink-0" />
                <input
                  ref={commandInputRef}
                  type="text"
                  value={commandQuery}
                  onChange={(e) => setCommandQuery(e.target.value)}
                  onKeyDown={handleCommandKeyDown}
                  placeholder="Jump to a page, project, task, or action..."
                  className="flex-1 bg-transparent border-0 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-0 p-0"
                />
                {commandQuery ? (
                  <button
                    type="button"
                    onClick={() => setCommandQuery('')}
                    className="p-1 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-text-muted bg-surface-subtle border border-border rounded">
                    ESC
                  </kbd>
                )}
              </div>

              {/* Results List */}
              <div className="max-h-[380px] overflow-y-auto p-2 flex flex-col gap-2">
                {groupedCommands.length === 0 ? (
                  <div className="py-12 text-center text-xs text-text-muted">
                    No matching pages, projects, or tasks found.
                  </div>
                ) : (
                  groupedCommands.map((group) => (
                    <div key={group.name} className="flex flex-col gap-0.5">
                      <span className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-text-muted">
                        {group.name}
                      </span>
                      {group.items.map(({ item, flatIndex }) => {
                        const Icon = item.icon;
                        const isSelected = flatIndex === activeIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setActiveIndex(flatIndex)}
                            onClick={item.onSelect}
                            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left transition-colors relative ${
                              isSelected
                                ? 'bg-copper-50 text-text-primary dark:bg-copper-500/[0.14]'
                                : 'text-text-secondary hover:bg-surface-hover'
                            }`}
                          >
                            {isSelected && (
                              <span
                                className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-copper-600"
                                aria-hidden="true"
                              />
                            )}
                            <div
                              className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 border ${
                                isSelected
                                  ? 'bg-surface border-copper-500/30 text-copper-600 dark:text-amber-400'
                                  : 'bg-surface-subtle border-border text-text-muted'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[13px] font-medium text-text-primary truncate">
                                {item.label}
                              </p>
                              {item.subtitle && (
                                <p className="text-[11px] text-text-muted truncate">
                                  {item.subtitle}
                                </p>
                              )}
                            </div>
                            {item.badge && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-subtle border border-border text-text-muted shrink-0">
                                {item.badge}
                              </span>
                            )}
                            {isSelected ? (
                              <CornerDownLeft className="w-3.5 h-3.5 text-copper-600 shrink-0" />
                            ) : (
                              <ArrowRight className="w-3 h-3 text-text-muted/40 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>

              {/* Footer Hints */}
              <div className="px-4 py-2.5 border-t border-border bg-surface-subtle/50 flex items-center justify-between text-[11px] text-text-muted">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <kbd className="px-1 py-0.5 font-mono text-[10px] bg-surface border border-border rounded">↑</kbd>
                    <kbd className="px-1 py-0.5 font-mono text-[10px] bg-surface border border-border rounded">↓</kbd>
                    Navigate
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 font-mono text-[10px] bg-surface border border-border rounded">↵</kbd>
                    Open
                  </span>
                </div>
                <span className="font-mono text-[10px] tracking-wide">Engineering PMS</span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
