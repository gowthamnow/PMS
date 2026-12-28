import React, { useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { Task } from '../types';
import { Tabs, TabItem } from '../components/ui/Tabs';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Spinner } from '../components/ui/Spinner';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/ui/Select';
import { TaskRow } from '../components/tasks/TaskRow';
import { TaskFilters, TaskFilterValues } from '../components/tasks/TaskFilters';
import { TaskModal, TaskFormData } from '../components/tasks/TaskModal';
import { formatDate, formatFileSize } from '../lib/utils';
import { ProjectVaultExplorer } from '../components/vault/ProjectVaultExplorer';
import { ProjectMilestonesTab } from '../components/projects/ProjectMilestonesTab';
import {
  FolderOpen,
  Kanban,
  Plus,
  Users,
  FileText,
  Clock,
  Calendar,
  CheckCircle2,
  Trash2,
  Download,
  AlertTriangle,
  BellRing,
  Camera,
  Building2,
  ArrowRight,
  ArrowLeft,
  Flag,
} from 'lucide-react';
import toast from 'react-hot-toast';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('overview');
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [memberRole, setMemberRole] = useState('MEMBER');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  // Task filters for Tasks tab
  const [taskFilters, setTaskFilters] = useState<TaskFilterValues>({
    search: '',
    status: [],
    priority: [],
    assignee_id: '',
  });

  const isAdmin = user?.role === 'ADMIN';
  const isManagerOrAdmin = isAdmin || user?.role === 'PROJECT_MANAGER';
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !id) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Project image must be under 10MB.');
      return;
    }
    try {
      setIsUploadingCover(true);
      await api.projects.uploadProjectImage(id, file);
      // Fixed cache key bug: matches ['projects', id] queryKey
      queryClient.invalidateQueries({ queryKey: ['projects', id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project cover image updated!');
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to update project image.');
    } finally {
      setIsUploadingCover(false);
      e.target.value = '';
    }
  };

  // 1. Fetch Project Details
  const {
    data: project,
    isLoading: isLoadingProject,
    error: projectError,
  } = useQuery({
    queryKey: ['projects', id],
    queryFn: () => api.projects.getProject(id!),
    enabled: !!id,
  });

  // 2. Fetch Project Stats
  const { data: stats } = useQuery({
    queryKey: ['projects', id, 'stats'],
    queryFn: () => api.projects.getProjectStats(id!),
    enabled: !!id,
  });

  // 3. Fetch Tasks for this Project
  const { data: tasksData, isLoading: isLoadingTasks } = useQuery({
    queryKey: ['tasks', { project_id: id, ...taskFilters }],
    queryFn: () =>
      api.tasks.getTasks({
        project_id: id,
        search: taskFilters.search || undefined,
        status: taskFilters.status.length > 0 ? taskFilters.status : undefined,
        priority: taskFilters.priority.length > 0 ? taskFilters.priority : undefined,
        assignee_id: taskFilters.assignee_id || undefined,
        page: 1,
        page_size: 50,
      }),
    enabled: !!id,
  });

  // 4. Fetch Members
  const { data: members = [], isLoading: isLoadingMembers } = useQuery({
    queryKey: ['projects', id, 'members'],
    queryFn: () => api.projects.getProjectMembers(id!),
    enabled: !!id,
  });

  // 5. Fetch Users (strictly scoped to this project's workspace)
  const { data: allUsersData } = useQuery({
    queryKey: ['users', { workspace_id: project?.workspace_id, page: 1, page_size: 100 }],
    queryFn: () =>
      api.users.getUsers({
        workspace_id: project?.workspace_id || undefined,
        page: 1,
        page_size: 100,
      }),
    enabled: !!project,
  });

  // 6. Fetch Attachments
  const { data: attachments = [] } = useQuery({
    queryKey: ['attachments', { project_id: id }],
    queryFn: () => api.attachments.getAttachments({ project_id: id }),
    enabled: !!id,
  });

  // 7. Fetch Milestones (for tab count badge)
  const { data: milestones = [] } = useQuery({
    queryKey: ['milestones', id],
    queryFn: () => api.milestones.list(id!),
    enabled: !!id,
  });

  // Create Task Mutation
  const createTaskMutation = useMutation({
    mutationFn: (data: TaskFormData) => api.tasks.createTask(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['projects', id, 'stats'] });
      setIsTaskModalOpen(false);
      toast.success('Task created successfully');
    },
    onError: () => toast.error('Failed to create task'),
  });

  // Add Member Mutation
  const addMemberMutation = useMutation({
    mutationFn: () => api.projects.addProjectMember(id!, selectedUserId, memberRole),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', id, 'members'] });
      queryClient.invalidateQueries({ queryKey: ['projects', id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setIsMemberModalOpen(false);
      setSelectedUserId('');
      setMemberRole('MEMBER');
      toast.success('Member assigned to project! Startup email dispatched.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to add member');
    },
  });

  // Update Member Role Mutation
  const updateMemberRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      api.projects.updateProjectMemberRole(id!, userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', id, 'members'] });
      queryClient.invalidateQueries({ queryKey: ['projects', id] });
      toast.success('Member role updated successfully');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to update member role');
    },
  });

  // Remove Member Mutation
  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) => api.projects.removeProjectMember(id!, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', id, 'members'] });
      queryClient.invalidateQueries({ queryKey: ['projects', id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Member removed');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to remove member');
    },
  });

  // Task Delete Mutation for Admin
  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: string) => api.tasks.deleteTask(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['projects', id, 'stats'] });
      setTaskToDelete(null);
      toast.success('Task deleted successfully');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to delete task');
    },
  });

  // Project Delete Mutation
  const deleteProjectMutation = useMutation({
    mutationFn: () => api.projects.deleteProject(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project deleted successfully');
      navigate('/projects');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to delete project');
    },
  });

  // Stale Task Pending Reminders Trigger Mutation
  const sendStaleRemindersMutation = useMutation({
    mutationFn: () => api.tasks.checkStaleNotifications(24, true, id),
    onSuccess: (data: any) => {
      const recipientCount = data.recipients?.length || 0;
      const ccInfo =
        data.cc_recipients && data.cc_recipients.length > 0
          ? ` (CC: ${data.cc_recipients.join(', ')})`
          : '';
      toast.success(
        `Dispatched pending reminder email to ${recipientCount} team member(s)${ccInfo}`,
        { duration: 5000 }
      );
    },
    onError: () => toast.error('Failed to send pending reminders'),
  });

  if (isLoadingProject) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3">
        <Spinner size="lg" />
        <p className="text-xs text-text-muted">Loading project workspace...</p>
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <ErrorState
        title="Project Not Found"
        message="The requested project does not exist or has been removed."
        onRetry={() => navigate('/projects')}
      />
    );
  }

  const tabs: TabItem[] = [
    { id: 'overview', label: 'Overview', icon: <FolderOpen className="w-4 h-4" /> },
    {
      id: 'tasks',
      label: 'Tasks',
      icon: <CheckCircle2 className="w-4 h-4" />,
      count: tasksData?.total || stats?.total_tasks || 0,
    },
    {
      id: 'milestones',
      label: 'Milestones',
      icon: <Flag className="w-4 h-4" />,
      count: milestones.length,
    },
    {
      id: 'team',
      label: 'Team Members',
      icon: <Users className="w-4 h-4" />,
      count: members.length,
    },
    {
      id: 'files',
      label: 'Files & Vault',
      icon: <FileText className="w-4 h-4" />,
      count: attachments.length,
    },
  ];

  const projectTasksList = tasksData?.items || [];
  const totalTasks = stats?.total_tasks ?? tasksData?.total ?? projectTasksList.length;
  const doneTasks =
    stats?.completed_tasks ?? projectTasksList.filter((t) => t.status === 'DONE').length;
  const progressPercent = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  return (
    <div className="flex flex-col gap-5 animate-fade-in">
      {/* Back Nav */}
      <div className="flex items-center gap-2 text-xs text-text-secondary">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 hover:text-copper-700 font-medium transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Projects
        </Link>
      </div>

      {/* Cover Image / Schematic Banner */}
      <div className="relative w-full h-44 sm:h-52 rounded-xl overflow-hidden border border-border bg-slate-900 shadow-card group">
        {project.image_url ? (
          <img
            src={project.image_url}
            alt={project.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-950 via-slate-900 to-copper-950 flex items-center justify-between p-6 sm:p-8 relative overflow-hidden">
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.75) 1px, transparent 0)',
                backgroundSize: '22px 22px',
              }}
            />
            <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 left-1/3 w-64 h-64 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col gap-2 max-w-xl">
              <span className="inline-flex w-fit items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm text-[10px] font-mono uppercase tracking-widest text-amber-300 font-semibold">
                Hardware Engineering Project
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {project.name}
              </h2>
              <p className="text-xs text-slate-300/90 line-clamp-2 leading-relaxed">
                {project.description ||
                  project.objectives ||
                  'Hardware, PCB schematics, firmware and engineering deliverables.'}
              </p>
            </div>
            <div className="hidden md:flex relative z-10 flex-col items-end justify-center bg-white/5 border border-white/10 backdrop-blur-md rounded-xl px-5 py-3.5 text-right shrink-0">
              <span className="text-[10px] uppercase tracking-wider text-slate-300 font-semibold">
                Completion
              </span>
              <span className="text-3xl font-bold font-mono tabular-nums text-white mt-0.5">
                {progressPercent}%
              </span>
              <span className="text-[11px] font-mono tabular-nums text-amber-300/90 mt-0.5">
                {doneTasks}/{totalTasks} tasks done
              </span>
            </div>
          </div>
        )}

        {/* Change / Upload Cover Button (for PM & Admin) */}
        {isManagerOrAdmin && (
          <div className="absolute bottom-3 right-3 z-20">
            <input
              ref={coverInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handleCoverUpload}
            />
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              disabled={isUploadingCover}
              className="px-3 py-1.5 rounded-lg bg-black/65 hover:bg-black/85 backdrop-blur-md text-white text-xs font-medium flex items-center gap-1.5 transition-all border border-white/20 shadow-md cursor-pointer disabled:opacity-60"
            >
              <Camera className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {isUploadingCover
                  ? 'Uploading...'
                  : project.image_url
                  ? 'Change Cover'
                  : 'Upload Cover'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Header Action Bar */}
      <div className="bg-surface p-5 sm:p-6 border border-border rounded-xl shadow-subtle flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1.5 max-w-2xl min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-bold text-text-primary tracking-tight">
                {project.name}
              </h1>
              <Badge variant="project" value={project.status} size="md" />
              <Badge variant="priority" value={project.priority} size="md" />
              {project.workspace_name && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-surface-subtle text-text-secondary border border-border">
                  <Building2 className="w-3 h-3 text-text-muted" />
                  {project.workspace_name}
                </span>
              )}
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              {project.description || 'No project description provided.'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isManagerOrAdmin && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<BellRing className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
                isLoading={sendStaleRemindersMutation.isPending}
                onClick={() => sendStaleRemindersMutation.mutate()}
                title="Send daily email reminders to engineers for pending tasks with PM in CC"
              >
                Send Reminders
              </Button>
            )}
            <Link to={`/projects/${project.id}/board`}>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Kanban className="w-3.5 h-3.5 text-copper-600" />}
              >
                Kanban Board
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setIsTaskModalOpen(true)}
            >
              Add Task
            </Button>
            {isAdmin && (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                onClick={() => setIsDeleteModalOpen(true)}
              >
                Delete
              </Button>
            )}
          </div>
        </div>

        {/* Schedule & Progress Bar */}
        <div className="pt-3.5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-5 text-text-secondary">
            <div className="flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-text-muted" />
              <span>Start: {formatDate(project.start_date)}</span>
            </div>
            <div className="flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-text-muted" />
              <span>Target: {formatDate(project.target_date)}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 min-w-[220px]">
            <span className="text-[11px] text-text-muted tabular-nums whitespace-nowrap">
              {doneTasks}/{totalTasks} tasks
            </span>
            <div className="w-32 flex-1">
              <ProgressBar value={progressPercent} size="sm" showPercentage={false} />
            </div>
            <span className="font-mono text-xs font-semibold text-text-primary tabular-nums">
              {progressPercent}%
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 flex flex-col gap-5">
            {/* Engineering Objectives */}
            <div className="bg-surface p-5 rounded-xl border border-border shadow-subtle flex flex-col gap-3">
              <h3 className="text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                Engineering Objectives &amp; Milestones
              </h3>
              <div className="text-xs text-text-primary leading-relaxed bg-surface-subtle p-4 rounded-lg border border-border whitespace-pre-wrap">
                {project.objectives || 'No detailed objectives specified.'}
              </div>
            </div>

            {/* Project Documents Preview */}
            <div className="bg-surface p-5 rounded-xl border border-border shadow-subtle flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold text-text-secondary uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-copper-600" />
                  Attached Schematics &amp; Documents
                  <span className="font-mono tabular-nums text-text-muted">
                    ({attachments.length})
                  </span>
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab('files')}
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  className="text-xs text-copper-700 hover:text-copper-800"
                >
                  Open Vault
                </Button>
              </div>
              {attachments.length === 0 ? (
                <p className="text-xs text-text-muted italic py-2">
                  No files or schematics uploaded yet. Open the &ldquo;Files &amp; Vault&rdquo; tab
                  to organize CAD, Gerber, firmware, and PDF deliverables.
                </p>
              ) : (
                <div className="divide-y divide-border border border-border rounded-lg overflow-hidden text-xs">
                  {attachments.slice(0, 5).map((att) => (
                    <div
                      key={att.id}
                      className="p-3 flex items-center justify-between gap-3 bg-surface hover:bg-surface-hover transition-colors"
                    >
                      <div className="flex items-center gap-2.5 truncate min-w-0">
                        <FileText className="w-4 h-4 text-copper-600 shrink-0" />
                        <span className="font-medium text-text-primary truncate">
                          {att.filename}
                        </span>
                        <span className="text-[11px] text-text-muted shrink-0 font-mono tabular-nums">
                          {formatFileSize(att.file_size)}
                        </span>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Download className="w-3.5 h-3.5" />}
                        onClick={() => api.attachments.downloadAttachment(att.id, att.filename)}
                      >
                        Download
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right side metric cards */}
          <div className="flex flex-col gap-4">
            <div className="bg-surface p-5 rounded-xl border border-border shadow-subtle flex flex-col gap-3">
              <h4 className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                Task Breakdown
              </h4>
              <div className="flex flex-col gap-2 font-mono text-xs tabular-nums">
                <div className="flex justify-between py-1.5 border-b border-border">
                  <span className="text-text-secondary font-sans">To Do</span>
                  <span className="font-bold text-text-primary">
                    {stats?.tasks_by_status?.TODO || 0}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border">
                  <span className="text-blue-600 dark:text-blue-400 font-sans">In Progress</span>
                  <span className="font-bold text-text-primary">
                    {stats?.tasks_by_status?.IN_PROGRESS || 0}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border">
                  <span className="text-violet-600 dark:text-violet-400 font-sans">In Review</span>
                  <span className="font-bold text-text-primary">
                    {stats?.tasks_by_status?.IN_REVIEW || 0}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border">
                  <span className="text-red-600 dark:text-red-400 font-sans">Blocked</span>
                  <span className="font-bold text-text-primary">
                    {stats?.tasks_by_status?.BLOCKED || 0}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-emerald-600 dark:text-emerald-400 font-sans">Done</span>
                  <span className="font-bold text-text-primary">
                    {stats?.tasks_by_status?.DONE || 0}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-surface p-5 rounded-xl border border-border shadow-subtle flex flex-col gap-1.5">
              <h4 className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                Hours Invested
              </h4>
              <span className="font-mono text-3xl font-bold text-copper-700 tabular-nums mt-0.5">
                {stats?.total_hours_logged ?? stats?.total_hours ?? 0}h
              </span>
              <p className="text-[11px] text-text-muted">
                Total logged across all engineering tasks
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Tasks List */}
      {activeTab === 'tasks' && (
        <div className="flex flex-col gap-4">
          <TaskFilters
            filters={taskFilters}
            onChange={setTaskFilters}
            users={allUsersData?.items || []}
            className="flex-1"
          />

          <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-subtle">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle font-semibold text-text-secondary uppercase tracking-wider text-[11px]">
                    <th className="w-10 px-4 py-3 text-center">#</th>
                    <th className="w-24 px-4 py-3">ID</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="w-32 px-4 py-3">Status</th>
                    <th className="w-28 px-4 py-3">Priority</th>
                    <th className="w-36 px-4 py-3">Assignee</th>
                    <th className="w-28 px-4 py-3">Due Date</th>
                    <th className="w-28 px-4 py-3 text-right">Logged / Est</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {isLoadingTasks ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center">
                        <Spinner size="md" />
                      </td>
                    </tr>
                  ) : !tasksData?.items || tasksData.items.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-text-muted italic">
                        No tasks match the filter criteria.
                      </td>
                    </tr>
                  ) : (
                    tasksData.items.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        onClick={(t) => navigate(`/tasks/${t.id}`)}
                        onDelete={isAdmin ? (t) => setTaskToDelete(t) : undefined}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Milestones & Timeline */}
      {activeTab === 'milestones' && (
        <ProjectMilestonesTab projectId={project.id} canManage={isManagerOrAdmin} />
      )}

      {/* Tab 4: Team Members */}
      {activeTab === 'team' && (
        <div className="bg-surface p-5 rounded-xl border border-border shadow-subtle flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-border">
            <div>
              <h3 className="text-sm font-bold text-text-primary">Project Team Members</h3>
              <p className="text-xs text-text-muted mt-0.5">
                Engineers and managers assigned to this project.
              </p>
            </div>
            {isManagerOrAdmin && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => setIsMemberModalOpen(true)}
              >
                Assign Member
              </Button>
            )}
          </div>

          {isLoadingMembers ? (
            <div className="py-12 text-center">
              <Spinner size="md" />
            </div>
          ) : members.length === 0 ? (
            <EmptyState
              heading="No Team Members"
              description="Assign engineers, schematic reviewers, or technicians to this project."
              action={
                isManagerOrAdmin
                  ? { label: 'Assign First Member', onClick: () => setIsMemberModalOpen(true) }
                  : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {members.map((m) => (
                <div
                  key={m.id || m.user_id}
                  className="p-3.5 rounded-lg border border-border bg-surface-subtle/70 hover:bg-surface-hover transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={m.user?.full_name || 'Engineer'} size="md" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold text-text-primary truncate">
                        {m.user?.full_name}
                      </span>
                      <span className="text-[11px] text-text-muted truncate">{m.user?.email}</span>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        {isManagerOrAdmin ? (
                          <select
                            value={m.role}
                            onChange={(e) =>
                              updateMemberRoleMutation.mutate({
                                userId: m.user_id,
                                role: e.target.value,
                              })
                            }
                            aria-label={`Role for ${m.user?.full_name}`}
                            className="text-[11px] font-medium bg-surface border border-border-strong rounded px-2 py-0.5 text-text-primary hover:border-copper-600 focus:outline-none focus:ring-2 focus:ring-copper-500/20 cursor-pointer"
                          >
                            <option value="MEMBER">Engineer / Member</option>
                            <option value="MANAGER">Project Manager</option>
                            <option value="VIEWER">Viewer / Observer</option>
                          </select>
                        ) : (
                          <Badge variant="role" value={m.role} size="sm" />
                        )}
                      </div>
                    </div>
                  </div>

                  {isManagerOrAdmin && (
                    <button
                      type="button"
                      onClick={() => removeMemberMutation.mutate(m.user_id)}
                      className="text-text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 p-1.5 rounded-md transition-colors shrink-0"
                      title="Remove from project"
                      aria-label={`Remove ${m.user?.full_name} from project`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Files / Vault Storage */}
      {activeTab === 'files' && (
        <ProjectVaultExplorer projectId={project.id} projectName={project.name} />
      )}

      {/* Task Creation Modal */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmit={async (data) => {
          await createTaskMutation.mutateAsync(data);
        }}
        projects={[project]}
        users={allUsersData?.items || []}
        defaultProjectId={project.id}
      />

      {/* Add Member Modal */}
      <Modal
        isOpen={isMemberModalOpen}
        onClose={() => setIsMemberModalOpen(false)}
        title="Assign Team Member to Project"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setIsMemberModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!selectedUserId}
              isLoading={addMemberMutation.isPending}
              onClick={() => addMemberMutation.mutate()}
            >
              Assign
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Select
            label="User"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            required
          >
            <option value="">Select an engineer or manager</option>
            {allUsersData?.items
              ?.filter(
                (u) =>
                  (!project?.workspace_id ||
                    u.workspace_id === project?.workspace_id ||
                    u.username === 'ai_engineer') &&
                  !members.some((m) => m.user_id === u.id)
              )
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} ({u.email})
                </option>
              ))}
          </Select>

          <Select
            label="Project Role"
            value={memberRole}
            onChange={(e) => setMemberRole(e.target.value)}
          >
            <option value="MEMBER">Engineer / Member</option>
            <option value="MANAGER">Project Manager</option>
            <option value="VIEWER">Viewer / Observer</option>
          </Select>
        </div>
      </Modal>

      {/* Delete Task Confirmation Modal */}
      {taskToDelete && (
        <Modal
          isOpen={!!taskToDelete}
          onClose={() => setTaskToDelete(null)}
          title="Delete Task Confirmation"
          footer={
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setTaskToDelete(null)}
                disabled={deleteTaskMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={deleteTaskMutation.isPending}
                onClick={() => taskToDelete && deleteTaskMutation.mutate(taskToDelete.id)}
              >
                Permanently Delete
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-2">
            <p className="text-xs text-text-secondary leading-relaxed">
              Are you sure you want to permanently delete task{' '}
              <strong className="text-text-primary font-mono tabular-nums">
                #ENG-
                {taskToDelete.task_number ? taskToDelete.task_number.toString().padStart(3, '0') : ''}
              </strong>{' '}
              — <strong className="text-text-primary">{taskToDelete.title}</strong>?
            </p>
            <p className="text-[11px] text-red-600 dark:text-red-400 font-medium">
              This action cannot be undone and will remove this task from all sprint boards,
              project metrics, and timesheets.
            </p>
          </div>
        </Modal>
      )}

      {/* Delete Project Confirmation Modal */}
      {isAdmin && (
        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          title="Delete Project"
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 p-3.5 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-lg text-xs text-red-700 dark:text-red-300">
              <AlertTriangle className="w-5 h-5 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
              <div>
                <p className="font-semibold text-red-900 dark:text-red-200">
                  Are you sure you want to permanently delete this project?
                </p>
                <p className="mt-1 leading-relaxed">
                  This action will permanently delete <strong>{project.name}</strong> along with all
                  associated tasks, deliverables, time entries, and uploaded files. This cannot be
                  undone.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleteProjectMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={deleteProjectMutation.isPending}
                onClick={() => deleteProjectMutation.mutate()}
              >
                Permanently Delete
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
