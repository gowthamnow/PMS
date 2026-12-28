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
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Logo } from '../ui/Logo';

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
          'flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors relative group',
          isActive
            ? 'bg-copper-50 text-copper-800 font-semibold'
            : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary',
          isCollapsed && 'lg:justify-center lg:px-2'
        )}
      >
        {isActive && (
          <span
            className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-copper-600"
            aria-hidden="true"
          />
        )}
        <Icon
          className={cn(
            'w-[17px] h-[17px] shrink-0 transition-colors',
            isActive ? 'text-copper-600' : 'text-text-muted group-hover:text-text-secondary'
          )}
        />
        <span className={cn('truncate flex-1', isCollapsed && 'lg:hidden')}>{item.label}</span>
        {item.badge !== undefined && (
          <span
            className={cn(
              'font-mono text-[10px] font-semibold leading-none rounded-full tabular-nums',
              isCollapsed
                ? 'lg:absolute lg:top-1.5 lg:right-1.5 lg:w-2 lg:h-2 lg:p-0 bg-red-500 text-transparent lg:overflow-hidden'
                : 'px-1.5 py-0.5 bg-red-500 text-white'
            )}
          >
            {item.badge}
          </span>
        )}
      </NavLink>
    );
  };

  return (
    <aside
      className={cn(
        'fixed top-0 left-0 bottom-0 z-40 bg-surface border-r border-border transition-all duration-200 flex flex-col',
        isCollapsed ? 'lg:w-[64px]' : 'lg:w-[236px]',
        'w-[260px]',
        isMobileOpen ? 'translate-x-0 shadow-modal' : '-translate-x-full lg:translate-x-0'
      )}
    >
      {/* Brand Header */}
      <div
        className={cn(
          'h-[56px] border-b border-border flex items-center px-3.5 justify-between shrink-0',
          isCollapsed && 'lg:justify-center lg:px-2'
        )}
      >
        <NavLink to="/dashboard" className="min-w-0">
          <Logo size="sm" showText={!isCollapsed || isMobileOpen} />
        </NavLink>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-hover"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto py-3 px-2.5 flex flex-col gap-4" aria-label="Main navigation">
        <div className="flex flex-col gap-0.5">
          {!isCollapsed && (
            <span className="px-2.5 mb-1 text-[10px] font-semibold tracking-wider uppercase text-text-muted">
              Workspace
            </span>
          )}
          {coreNavItems.map(renderNavLink)}
        </div>

        <div className="flex flex-col gap-0.5">
          {!isCollapsed && (
            <span className="px-2.5 mb-1 text-[10px] font-semibold tracking-wider uppercase text-text-muted">
              Operations
            </span>
          )}
          {opsNavItems.map(renderNavLink)}
        </div>

        {user?.role === 'ADMIN' && (
          <div className="flex flex-col gap-0.5 pt-2 border-t border-border">
            {!isCollapsed && (
              <span className="px-2.5 mb-1 text-[10px] font-semibold tracking-wider uppercase text-text-muted">
                Admin
              </span>
            )}
            {adminNavItems.map(renderNavLink)}
          </div>
        )}
      </nav>

      {/* Footer: Settings + Collapse Toggle */}
      <div className="p-2.5 border-t border-border flex flex-col gap-1 shrink-0">
        {renderNavLink({ label: 'Settings', icon: Settings, href: '/settings' })}

        <button
          type="button"
          onClick={onToggleCollapse}
          className={cn(
            'hidden lg:flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors',
            isCollapsed && 'justify-center px-2'
          )}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="w-[17px] h-[17px] shrink-0" />
          ) : (
            <>
              <PanelLeftClose className="w-[17px] h-[17px] shrink-0" />
              <span className="truncate">Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
