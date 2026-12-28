import React, { useState, useRef, useEffect } from 'react';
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

  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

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

  const unreadCount = unreadData?.unread_count ?? unreadData?.count ?? 0;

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

  return (
    <header
      className={`fixed top-0 right-0 z-20 h-[56px] bg-surface/95 backdrop-blur-md border-b border-border transition-all duration-200 flex items-center justify-between px-4 sm:px-6 left-0 ${
        isSidebarCollapsed ? 'lg:left-[64px]' : 'lg:left-[236px]'
      }`}
    >
      {/* Left: Mobile Menu + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-1.5 rounded-md text-text-secondary hover:text-text-primary hover:bg-surface-hover"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-text-secondary min-w-0">
          {breadcrumbItems.map((item, idx) => (
            <React.Fragment key={item.url}>
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0" />}
              {item.isLast ? (
                <span className="font-semibold text-text-primary truncate">{item.title}</span>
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

      {/* Right: Workspace Switcher, Theme Toggle, Notifications, Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {user?.role === 'ADMIN' ? (
          <div className="relative" ref={workspaceDropdownRef}>
            <button
              type="button"
              onClick={() => setWorkspaceDropdownOpen((prev) => !prev)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-surface-subtle hover:bg-surface-hover border border-border text-xs font-medium text-text-primary transition-colors"
              title="Switch active workspace"
            >
              <Building2 className="w-3.5 h-3.5 text-copper-600 shrink-0" />
              <span className="hidden sm:inline font-medium max-w-[160px] truncate">
                {user?.workspace_name || 'All Workspaces'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-text-muted transition-transform ${
                  workspaceDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {workspaceDropdownOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-surface border border-border rounded-lg shadow-modal py-1 z-50 animate-fade-in">
                <div className="px-3.5 py-2 border-b border-border flex items-center justify-between">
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
                      !user?.workspace_id ? 'bg-copper-50 text-copper-800 font-semibold' : 'text-text-secondary'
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
                          isSelected ? 'bg-copper-50 text-copper-800 font-semibold' : 'text-text-secondary'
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
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-subtle border border-border text-xs text-text-secondary">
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
          className="p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-md transition-colors"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle color theme"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications */}
        <Link
          to="/notifications"
          className="relative p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-md transition-colors"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-0.5 flex items-center justify-center rounded-full bg-red-500 text-white text-[9px] font-bold leading-none tabular-nums">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        {/* Divider */}
        <div className="h-5 w-px bg-border mx-0.5 hidden sm:block" />

        {/* User Profile Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center gap-2 p-1 pr-2 rounded-md hover:bg-surface-hover transition-colors"
          >
            <Avatar name={user?.full_name || user?.username || 'U'} src={user?.avatar_url} size="sm" />
            <span className="hidden md:inline text-xs font-medium text-text-primary max-w-[120px] truncate">
              {user?.full_name || user?.username}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-text-muted hidden md:block" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-surface border border-border rounded-lg shadow-modal py-1 z-50 animate-fade-in">
              <div className="px-3.5 py-2.5 border-b border-border">
                <p className="text-xs font-semibold text-text-primary truncate">{user?.full_name}</p>
                <p className="text-[11px] text-text-muted truncate">{user?.email}</p>
                <div className="mt-1.5">
                  <Badge variant="role" value={user?.role} size="sm" />
                </div>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate('/settings?tab=profile');
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs text-text-secondary hover:bg-surface-hover hover:text-text-primary flex items-center gap-2"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  Profile &amp; Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate('/settings');
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs text-text-secondary hover:bg-surface-hover hover:text-text-primary flex items-center gap-2"
                >
                  <Settings className="w-3.5 h-3.5" />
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
                  className="w-full px-3.5 py-2 text-left text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2 font-medium"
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
  );
};
