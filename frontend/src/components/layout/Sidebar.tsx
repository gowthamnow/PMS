import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { cn } from '../../lib/utils';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  MessageSquare,
  Users,
  Clock,
  BarChart3,
  Bell,
  Settings,
  UserCog,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Palette,
  ArrowUpRight,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Logo } from '../ui/Logo';
import { Avatar } from '../ui/Avatar';

interface NavItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  badge?: number;
}

export interface SidebarProps {
  isCollapsed: boolean;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  isMobileOpen = false,
  onCloseMobile,
  onToggleCollapse,
}) => {
  const { user } = useAuth();
  const location = useLocation();

  const { data: unreadData } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => api.notifications.getUnreadCount(),
    refetchInterval: 30000,
  });

  const unreadCount = unreadData?.unread_count ?? unreadData?.count ?? 0;

  const coreNavItems: NavItem[] = [
    { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { label: 'Projects', icon: FolderKanban, href: '/projects' },
    { label: 'Tasks', icon: CheckSquare, href: '/tasks' },
    { label: 'Messages', icon: MessageSquare, href: '/messages' },
  ];

  const opsNavItems: NavItem[] = [
    { label: 'Team', icon: Users, href: '/team' },
    { label: 'Timesheet', icon: Clock, href: '/timesheet' },
    { label: 'Reports', icon: BarChart3, href: '/reports' },
    {
      label: 'Notifications',
      icon: Bell,
      href: '/notifications',
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  const adminNavItems: NavItem[] = [
    { label: 'Users & Access', icon: UserCog, href: '/admin/users' },
    { label: 'System', icon: ShieldCheck, href: '/admin/system' },
  ];

  const renderNavLink = (item: NavItem) => {
    const Icon = item.icon;
    const isActive =
      location.pathname === item.href ||
      (item.href !== '/dashboard' && location.pathname.startsWith(item.href));

    return (
      <NavLink
        key={item.href}
        to={item.href}
        title={isCollapsed ? item.label : undefined}
        className={cn(
          'flex items-center gap-2.5 px-2.5 py-[7px] rounded-lg text-[13px] transition-all duration-150 relative group border',
          isActive
            ? 'bg-copper-50 text-copper-800 border-copper-500/20 font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.03),0_0_12px_-3px_var(--accent-glow)] dark:bg-copper-500/[0.12] dark:border-copper-500/25 dark:text-amber-300'
            : 'border-transparent text-text-secondary font-medium hover:bg-surface-hover/80 hover:text-text-primary',
          isCollapsed && 'lg:justify-center lg:px-2'
        )}
      >
        {isActive && (
          <span
            className="absolute -left-[1px] top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-copper-600 shadow-[0_0_8px_var(--accent-base)]"
            aria-hidden="true"
          />
        )}
        <Icon
          className={cn(
            'w-[16px] h-[16px] shrink-0 transition-transform duration-150 group-hover:scale-105',
            isActive
              ? 'text-copper-600 dark:text-amber-400'
              : 'text-text-muted group-hover:text-text-primary'
          )}
        />
        <span className={cn('truncate flex-1', isCollapsed && 'lg:hidden')}>{item.label}</span>
        {item.badge !== undefined && (
          <span
            className={cn(
              'font-mono text-[10px] font-semibold leading-none rounded-full tabular-nums',
              isCollapsed
                ? 'lg:absolute lg:top-1.5 lg:right-1.5 lg:w-2 lg:h-2 lg:p-0 bg-red-500 text-transparent lg:overflow-hidden ring-2 ring-surface'
                : 'px-1.5 py-0.5 bg-red-500 text-white shadow-sm'
            )}
          >
            {item.badge > 99 ? '99+' : item.badge}
          </span>
        )}
      </NavLink>
    );
  };

  return (
    <aside
      className={cn(
        'fixed top-0 left-0 bottom-0 z-40 glass-surface border-r border-border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col',
        isCollapsed ? 'lg:w-[68px]' : 'lg:w-[248px]',
        'w-[264px]',
        isMobileOpen ? 'translate-x-0 shadow-modal' : '-translate-x-full lg:translate-x-0'
      )}
    >
      {/* Brand Header */}
      <div
        className={cn(
          'h-[60px] border-b border-border/80 flex items-center px-3.5 justify-between shrink-0',
          isCollapsed && 'lg:justify-center lg:px-2'
        )}
      >
        <NavLink to="/dashboard" className="min-w-0 focus:outline-none">
          <Logo size="sm" showText={!isCollapsed || isMobileOpen} />
        </NavLink>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav
        className="flex-1 overflow-y-auto py-4 px-2.5 flex flex-col gap-5"
        aria-label="Main navigation"
      >
        <div className="flex flex-col gap-0.5">
          {!isCollapsed && (
            <span className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase text-text-muted/80">
              Workspace
            </span>
          )}
          {coreNavItems.map(renderNavLink)}
        </div>

        <div className="flex flex-col gap-0.5">
          {!isCollapsed && (
            <span className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase text-text-muted/80">
              Operations
            </span>
          )}
          {opsNavItems.map(renderNavLink)}
        </div>

        {user?.role === 'ADMIN' && (
          <div className="flex flex-col gap-0.5 pt-3 border-t border-border/70">
            {!isCollapsed && (
              <span className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase text-text-muted/80">
                Administration
              </span>
            )}
            {adminNavItems.map(renderNavLink)}
          </div>
        )}
      </nav>

      {/* Footer: Customize Theme Card + Settings + User Mini-Card + Collapse Toggle */}
      <div className="p-2.5 border-t border-border/80 flex flex-col gap-1.5 shrink-0 bg-surface-subtle/30">
        {!isCollapsed && (
          <NavLink
            to="/settings?tab=appearance"
            className="group relative overflow-hidden flex items-center gap-2.5 px-2.5 py-2 mb-0.5 rounded-xl border border-copper-500/20 bg-gradient-to-br from-copper-500/[0.11] via-copper-500/[0.05] to-transparent hover:from-copper-500/[0.16] hover:border-copper-500/35 transition-all duration-150 shadow-subtle"
          >
            <div className="w-7 h-7 rounded-lg bg-copper-600/15 dark:bg-copper-500/20 border border-copper-500/25 flex items-center justify-center shrink-0 text-copper-600 dark:text-amber-400">
              <Palette className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-[11.5px] font-semibold text-text-primary truncate">
                Customize Theme
              </p>
              <p className="text-[10px] text-text-muted truncate mt-0.5">
                Colors, glass &amp; density
              </p>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-text-muted group-hover:text-copper-600 dark:group-hover:text-amber-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
          </NavLink>
        )}

        {renderNavLink({ label: 'Settings', icon: Settings, href: '/settings' })}

        {/* User Mini-Card */}
        <NavLink
          to="/settings?tab=profile"
          title={isCollapsed ? `${user?.full_name || user?.username} (${user?.role})` : undefined}
          className={cn(
            'flex items-center gap-2.5 p-2 rounded-lg border border-border/70 bg-surface/70 hover:bg-surface hover:border-border-strong transition-all duration-150 shadow-subtle group',
            isCollapsed && 'lg:justify-center lg:p-1.5 lg:border-transparent lg:bg-transparent lg:shadow-none'
          )}
        >
          <div className="relative shrink-0">
            <Avatar
              name={user?.full_name || user?.username || 'U'}
              src={user?.avatar_url}
              size="sm"
            />
            <span
              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-surface"
              aria-hidden="true"
            />
          </div>
          <div className={cn('min-w-0 flex-1', isCollapsed && 'lg:hidden')}>
            <p className="text-[12px] font-semibold text-text-primary truncate leading-tight">
              {user?.full_name || user?.username}
            </p>
            <p className="text-[10px] font-mono text-text-muted uppercase tracking-wider truncate mt-0.5">
              {user?.workspace_name || user?.role || 'Member'}
            </p>
          </div>
        </NavLink>

        {/* Collapse Toggle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          className={cn(
            'hidden lg:flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors',
            isCollapsed && 'justify-center px-2'
          )}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="w-[16px] h-[16px] shrink-0" />
          ) : (
            <>
              <PanelLeftClose className="w-[16px] h-[16px] shrink-0" />
              <span className="truncate">Collapse rail</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
