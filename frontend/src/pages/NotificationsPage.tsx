import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { Notification } from '../types';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { EmptyState } from '../components/ui/EmptyState';
import { formatRelativeTime } from '../lib/utils';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  GitCommit,
  MessageSquare,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  // Fetch notifications
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.notifications.getNotifications(1, 50),
  });

  // Mark all read mutation
  const markAllReadMutation = useMutation({
    mutationFn: () => api.notifications.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('All notifications marked as read');
    },
    onError: () => toast.error('Failed to mark notifications as read'),
  });

  // Mark single read mutation
  const markReadMutation = useMutation({
    mutationFn: (id: string) => api.notifications.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.is_read) {
      await markReadMutation.mutateAsync(notif.id);
    }
    if (notif.related_task_id) {
      navigate(`/tasks/${notif.related_task_id}`);
    } else if (notif.related_project_id) {
      navigate(`/projects/${notif.related_project_id}`);
    }
  };

  const allNotifications = data?.items || [];
  const filteredNotifications =
    filter === 'unread' ? allNotifications.filter((n) => !n.is_read) : allNotifications;
  const unreadCount = allNotifications.filter((n) => !n.is_read).length;

  return (
    <div className="flex flex-col gap-5 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-border">
        <div>
          <h1 className="text-xl font-semibold text-text-primary tracking-tight">Notifications</h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Real-time updates for task status changes, code commits, reviews, and mentions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<CheckCheck className="w-3.5 h-3.5" />}
              isLoading={markAllReadMutation.isPending}
              onClick={() => markAllReadMutation.mutate()}
            >
              Mark All as Read
            </Button>
          )}
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-md font-medium transition-colors border tabular-nums ${
            filter === 'all'
              ? 'bg-copper-50 text-copper-800 font-semibold border-copper-200/70 dark:border-copper-500/30'
              : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'
          }`}
        >
          All ({allNotifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`px-3 py-1.5 rounded-md font-medium transition-colors border tabular-nums ${
            filter === 'unread'
              ? 'bg-copper-50 text-copper-800 font-semibold border-copper-200/70 dark:border-copper-500/30'
              : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notification List */}
      <div className="bg-surface border border-border rounded-xl shadow-card divide-y divide-border overflow-hidden">
        {isLoading ? (
          <div className="py-16 flex items-center justify-center">
            <Spinner size="md" />
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Bell className="w-5 h-5 text-text-muted" />}
              heading={filter === 'unread' ? 'No unread notifications' : 'No notifications'}
              description="You are all caught up on engineering alerts."
            />
          </div>
        ) : (
          filteredNotifications.map((notif) => {
            let icon = <Bell className="w-4 h-4 text-copper-600" />;
            let iconBg = 'bg-copper-50 border-copper-200/50 dark:border-copper-500/30';

            if (notif.type.includes('task')) {
              icon = <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
              iconBg = 'bg-blue-50 dark:bg-blue-950/40 border-blue-200/60 dark:border-blue-800/50';
            } else if (notif.type.includes('comment')) {
              icon = <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
              iconBg = 'bg-amber-50 dark:bg-amber-950/40 border-amber-200/60 dark:border-amber-800/50';
            } else if (notif.type.includes('git')) {
              icon = <GitCommit className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
              iconBg = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/60 dark:border-emerald-800/50';
            } else if (notif.type.includes('alert')) {
              icon = <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />;
              iconBg = 'bg-red-50 dark:bg-red-950/40 border-red-200/60 dark:border-red-800/50';
            }

            return (
              <div
                key={notif.id}
                onClick={() => handleNotificationClick(notif)}
                className={`p-4 flex items-start justify-between gap-4 cursor-pointer hover:bg-surface-hover/60 transition-colors text-xs ${
                  !notif.is_read ? 'bg-copper-50/40' : ''
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`p-2 rounded-lg border mt-0.5 shrink-0 ${iconBg}`}>{icon}</div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2">
                      <h4
                        className={`text-xs ${
                          !notif.is_read
                            ? 'font-semibold text-text-primary'
                            : 'font-medium text-text-secondary'
                        }`}
                      >
                        {notif.title}
                      </h4>
                      {!notif.is_read && (
                        <span className="w-2 h-2 rounded-full bg-copper-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-text-secondary mt-0.5 leading-relaxed">{notif.body}</p>
                    <span className="text-[11px] text-text-muted mt-1.5 font-mono tabular-nums">
                      {formatRelativeTime(notif.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
