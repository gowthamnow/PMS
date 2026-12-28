import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { AuditLogEntry } from '../../types';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Table, Column } from '../../components/ui/Table';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { formatDate, formatFileSize } from '../../lib/utils';
import {
  Server,
  HardDrive,
  Database,
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  GitBranch,
  GitCommit,
  Download,
  RotateCcw,
  Sparkles,
  Key,
} from 'lucide-react';
import toast from 'react-hot-toast';

export const SystemPage: React.FC = () => {
  const [logPage, setLogPage] = useState(1);
  const queryClient = useQueryClient();
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [aiModelInput, setAiModelInput] = useState('gemini-1.5-pro');
  const [isUpdatingAI, setIsUpdatingAI] = useState(false);

  // 1. Storage Quota
  const { data: quota, isLoading: isLoadingQuota } = useQuery({
    queryKey: ['attachments', 'quota'],
    queryFn: () => api.attachments.getQuota(),
  });

  // 2. System Info
  const {
    data: systemInfo,
    isLoading: isLoadingInfo,
    error,
    refetch,
  } = useQuery({
    queryKey: ['system', 'info'],
    queryFn: () => api.system.getInfo(),
  });

  // 3. Backup Status
  const { data: backupStatus } = useQuery({
    queryKey: ['system', 'backup-status'],
    queryFn: () => api.backup.getStatus(),
  });

  // 4. AI Config
  const { data: aiConfig } = useQuery({
    queryKey: ['system', 'ai-config'],
    queryFn: () => api.ai.getConfig(),
  });

  useEffect(() => {
    if (aiConfig?.model) {
      setAiModelInput(aiConfig.model);
    }
  }, [aiConfig?.model]);

  const triggerBackupMutation = useMutation({
    mutationFn: () => api.backup.createBackup(),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['system', 'backup-status'] });
      toast.success(data.message || 'Database snapshot created');
    },
    onError: () => toast.error('Failed to trigger backup snapshot'),
  });

  const updateAIMutation = useMutation({
    mutationFn: ({ key, model }: { key: string; model: string }) =>
      api.ai.updateConfig(key, model),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['system', 'ai-config'] });
      toast.success('Google Gemini API configuration updated');
      setApiKeyInput('');
      setIsUpdatingAI(false);
    },
    onError: () => toast.error('Failed to update Gemini API configuration'),
  });

  // 5. Audit Logs
  const { data: auditLogsData, isLoading: isLoadingLogs } = useQuery({
    queryKey: ['system', 'audit-logs', { page: logPage }],
    queryFn: () => api.system.getAuditLogs(logPage, 15),
  });

  if (error) {
    return (
      <ErrorState
        title="Could not load system telemetry"
        message="Please check database connectivity and try again."
        onRetry={refetch}
      />
    );
  }

  const logColumns: Column<AuditLogEntry>[] = [
    {
      key: 'created_at',
      header: 'Timestamp',
      className: 'font-mono text-text-muted tabular-nums whitespace-nowrap',
      render: (log) => formatDate(log.created_at, 'yyyy-MM-dd HH:mm:ss'),
    },
    {
      key: 'user',
      header: 'Operator',
      render: (log) => (
        <span className="font-medium text-text-primary">
          {log.user_name || 'System Daemon'}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (log) => (
        <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-surface-subtle text-text-primary border border-border">
          {log.action}
        </span>
      ),
    },
    {
      key: 'resource_type',
      header: 'Resource',
      render: (log) => (
        <span className="text-text-secondary capitalize">{log.resource_type}</span>
      ),
    },
    {
      key: 'details',
      header: 'Details',
      render: (log) => (
        <span className="text-text-muted text-[11px] font-mono truncate max-w-sm block">
          {log.details || '—'}
        </span>
      ),
    },
  ];

  const usedBytes = (quota as any)?.total_used_bytes ?? (quota as any)?.used_bytes ?? 0;
  const quotaBytes =
    (quota as any)?.total_quota_bytes ?? (quota as any)?.quota_bytes ?? 2 * 1024 * 1024 * 1024;
  const usedPercent =
    (quota as any)?.used_percentage ??
    (quotaBytes > 0 ? Math.round((usedBytes / quotaBytes) * 100) : 0);

  const isDbHealthy = systemInfo?.database_status === 'healthy';

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="pb-4 border-b border-border">
        <h1 className="text-2xl font-semibold text-text-primary tracking-tight">
          System &amp; Infrastructure
        </h1>
        <p className="text-xs text-text-secondary mt-1">
          Server health telemetry, storage quotas, backup snapshots, and security audit logs.
        </p>
      </div>

      {/* Storage and System Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Attachment Storage Quota */}
        <div className="bg-surface p-5 rounded-xl border border-border hover:border-border-strong transition-all shadow-card flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-copper-50 border border-copper-200/60 dark:border-copper-500/30 flex items-center justify-center text-copper-600">
                <HardDrive className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-text-primary">Attachment Storage</h3>
                <p className="text-[11px] text-text-muted">Encrypted object volume</p>
              </div>
            </div>
            <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-md bg-surface-subtle border border-border text-text-secondary tabular-nums">
              {formatFileSize(quotaBytes)}
            </span>
          </div>

          {isLoadingQuota ? (
            <div className="py-8 flex items-center justify-center">
              <Spinner size="md" />
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-2xl font-semibold font-mono text-text-primary tabular-nums">
                    {formatFileSize(usedBytes)}
                  </span>
                  <span className="text-xs text-text-muted ml-1.5 tabular-nums">
                    of {formatFileSize(quotaBytes)} used
                  </span>
                </div>
                <span className="font-mono text-sm font-semibold text-copper-700 tabular-nums">
                  {usedPercent}%
                </span>
              </div>

              <ProgressBar
                value={usedPercent}
                size="md"
                showPercentage={false}
                variant={usedPercent > 85 ? 'amber' : 'copper'}
              />

              <div className="flex items-center justify-between text-xs text-text-muted pt-2 border-t border-border">
                <span>Total Stored Files</span>
                <span className="font-mono font-medium text-text-primary tabular-nums">
                  {quota?.total_files || 0} files
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Card 2: System & Database Health */}
        <div className="bg-surface p-5 rounded-xl border border-border hover:border-border-strong transition-all shadow-card flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Server className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-text-primary">System Telemetry</h3>
                <p className="text-[11px] text-text-muted">Live runtime diagnostics</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              v{systemInfo?.version || '1.0.0'}
            </span>
          </div>

          {isLoadingInfo ? (
            <div className="py-8 flex items-center justify-center">
              <Spinner size="md" />
            </div>
          ) : (
            <div className="flex flex-col gap-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-lg bg-surface-subtle border border-border">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-text-muted" />
                  <span className="font-medium text-text-primary">PostgreSQL Database</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {isDbHealthy ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                  )}
                  <span
                    className={`font-semibold capitalize ${
                      isDbHealthy
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {systemInfo?.database_status || 'healthy'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-border">
                <span className="text-text-secondary">Environment</span>
                <span className="font-mono font-medium text-text-primary uppercase">
                  {systemInfo?.environment || 'Production'}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5">
                <span className="text-text-secondary flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-text-muted" />
                  System Uptime
                </span>
                <span className="font-mono text-text-primary tabular-nums">
                  {systemInfo?.uptime_seconds
                    ? `${Math.floor(systemInfo.uptime_seconds / 3600)}h ${Math.floor(
                        (systemInfo.uptime_seconds % 3600) / 60
                      )}m`
                    : 'Active'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Git Backup & Google Gemini AI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 3: Git & Instant Database Restore */}
        <div className="bg-surface border border-border rounded-xl shadow-card p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-copper-600" />
                <h3 className="text-sm font-semibold text-text-primary">
                  Git Version &amp; Instant Restore
                </h3>
              </div>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-copper-50 text-copper-800 border border-copper-200/60 dark:border-copper-500/30 font-medium">
                {backupStatus?.git_branch || 'main'}
              </span>
            </div>

            <div className="flex flex-col gap-2.5 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-border gap-3">
                <span className="text-text-secondary flex items-center gap-1.5 shrink-0">
                  <GitCommit className="w-3.5 h-3.5 text-text-muted" />
                  Latest Commit
                </span>
                <span
                  className="font-mono text-text-primary truncate max-w-[210px]"
                  title={backupStatus?.git_commit}
                >
                  {backupStatus?.git_commit || 'Synchronized'}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-border gap-3">
                <span className="text-text-secondary flex items-center gap-1.5 shrink-0">
                  <Database className="w-3.5 h-3.5 text-text-muted" />
                  Latest Snapshot
                </span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400 font-medium tabular-nums truncate">
                  {backupStatus?.latest_db_snapshot_size
                    ? `${backupStatus.latest_db_snapshot_size} (${backupStatus.latest_db_snapshot_time})`
                    : 'Pending creation'}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-surface-subtle border border-border flex flex-col gap-1.5">
                <span className="text-[10px] uppercase font-semibold text-text-muted tracking-wider">
                  Terminal Restore Command
                </span>
                <code className="text-[11px] font-mono text-text-primary select-all bg-surface px-2.5 py-1.5 rounded-md border border-border overflow-x-auto">
                  {backupStatus?.restore_command || 'sudo ./scripts/restore.sh'}
                </code>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              isLoading={triggerBackupMutation.isPending}
              onClick={() => triggerBackupMutation.mutate()}
            >
              Create Snapshot
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Download className="w-3.5 h-3.5" />}
              onClick={() => api.backup.downloadSnapshot()}
            >
              Download (.sql.gz)
            </Button>
          </div>
        </div>

        {/* Card 4: Google Gemini Cloud AI */}
        <div className="bg-surface border border-border rounded-xl shadow-card p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-copper-600" />
                <h3 className="text-sm font-semibold text-text-primary">Google Gemini Cloud AI</h3>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-[11px] px-2 py-0.5 rounded-md font-medium border ${
                  aiConfig?.has_api_key
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50'
                    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/50'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    aiConfig?.has_api_key ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {aiConfig?.has_api_key ? 'Cloud Live' : 'Rule Engine'}
              </span>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-border">
                <span className="text-text-secondary">Target Model</span>
                <span className="font-mono font-medium text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/40 px-2 py-0.5 rounded-md border border-violet-200 dark:border-violet-800/50">
                  {aiConfig?.model || 'gemini-1.5-pro'}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-text-secondary text-[11px]">Active Capabilities</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    'Task Bug Auto-Solver',
                    'Project AI Copilot',
                    'Datasheet Analyzer',
                    'Patch Synthesis',
                  ].map((cap) => (
                    <span
                      key={cap}
                      className="px-2.5 py-1.5 rounded-md bg-surface-subtle border border-border text-[11px] text-text-secondary font-medium flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      {cap}
                    </span>
                  ))}
                </div>
              </div>

              {isUpdatingAI && (
                <div className="flex flex-col gap-3 pt-3 border-t border-border">
                  <Select
                    label="Select Gemini Model"
                    value={aiModelInput}
                    onChange={(e) => setAiModelInput(e.target.value)}
                  >
                    <option value="gemini-1.5-pro" className="bg-surface text-text-primary">
                      Gemini 1.5 Pro (Code Synthesis &amp; Reasoning)
                    </option>
                    <option value="gemini-2.0-flash" className="bg-surface text-text-primary">
                      Gemini 2.0 Flash (Next-Gen Ultra Fast)
                    </option>
                    <option value="gemini-1.5-flash" className="bg-surface text-text-primary">
                      Gemini 1.5 Flash (Lightweight Fast)
                    </option>
                  </Select>

                  <Input
                    label="Google Gemini API Key"
                    type="password"
                    placeholder="AIzaSy..."
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                  />

                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={!apiKeyInput.trim() || updateAIMutation.isPending}
                      isLoading={updateAIMutation.isPending}
                      onClick={() =>
                        updateAIMutation.mutate({ key: apiKeyInput.trim(), model: aiModelInput })
                      }
                    >
                      Save Configuration
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setIsUpdatingAI(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-text-muted">
              {aiConfig?.has_api_key
                ? 'API key stored securely'
                : 'Using built-in expert diagnostics'}
            </span>
            {!isUpdatingAI && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Key className="w-3.5 h-3.5 text-copper-600" />}
                onClick={() => setIsUpdatingAI(true)}
              >
                {aiConfig?.has_api_key ? 'Update Key' : 'Configure Key'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-surface border border-border rounded-xl shadow-card p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-copper-600" />
            <h3 className="text-sm font-semibold text-text-primary">System Audit Trail</h3>
          </div>
        </div>

        <Table
          columns={logColumns}
          data={auditLogsData?.items || []}
          isLoading={isLoadingLogs}
          page={auditLogsData?.page || 1}
          totalPages={auditLogsData?.pages || 1}
          totalCount={auditLogsData?.total || 0}
          onPageChange={setLogPage}
          emptyMessage="No audit logs recorded yet."
        />
      </div>
    </div>
  );
};
