import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { Project } from '../types';
import { Table, Column } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { DatePicker } from '../components/ui/DatePicker';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDate } from '../lib/utils';
import {
  Plus,
  Search,
  FolderPlus,
  X,
  LayoutGrid,
  List,
  Trash2,
  AlertTriangle,
  Building2,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Activity,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { ProjectCard3D } from '../components/projects/ProjectCard3D';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';

const projectSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  description: z.string().optional(),
  objectives: z.string().optional(),
  status: z.enum(['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  start_date: z.string().optional(),
  target_date: z.string().optional(),
  workspace_id: z.string().optional(),
});

type ProjectFormData = z.infer<typeof projectSchema>;

export const ProjectsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [workspaceFilter, setWorkspaceFilter] = useState<string>('');
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  // Fetch workspaces (for admin workspace switching & assignment)
  const { data: workspaces = [] } = useQuery({
    queryKey: ['workspaces'],
    queryFn: () => api.workspaces.getWorkspaces(),
  });

  // Fetch projects query
  const { data, isLoading } = useQuery({
    queryKey: ['projects', { page, status: statusFilter, search, workspaceFilter }],
    queryFn: () =>
      api.projects.getProjects({
        page,
        page_size: 12,
        status: statusFilter || undefined,
        search: search || undefined,
        workspace_id: workspaceFilter || undefined,
      }),
  });

  // Create project form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: '',
      description: '',
      objectives: '',
      status: 'PLANNING',
      priority: 'MEDIUM',
      start_date: '',
      target_date: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (newProject: ProjectFormData) => api.projects.createProject(newProject),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setIsCreateModalOpen(false);
      reset();
      toast.success('Project created successfully');
      navigate(`/projects/${created.id}`);
    },
    onError: () => toast.error('Failed to create project'),
  });

  const handleCreateSubmit = async (formData: ProjectFormData) => {
    await createMutation.mutateAsync(formData);
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.projects.deleteProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setProjectToDelete(null);
      toast.success('Project deleted successfully');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to delete project');
    },
  });

  const columns: Column<Project>[] = [
    {
      key: 'name',
      header: 'Project Name',
      render: (p) => (
        <div className="flex flex-col min-w-0">
          <span className="font-semibold text-text-primary text-xs hover:text-copper-700 transition-colors truncate">
            {p.name}
          </span>
          <span className="text-[11px] text-text-muted truncate max-w-xs mt-0.5">
            {p.description || 'No description'}
          </span>
        </div>
      ),
    },
    {
      key: 'workspace',
      header: 'Workspace',
      render: (p) => (
        <span className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
          {p.workspace_name ? (
            <>
              <Building2 className="w-3.5 h-3.5 text-text-muted shrink-0" />
              <span className="truncate max-w-[140px]">{p.workspace_name}</span>
            </>
          ) : (
            <span className="text-text-muted">—</span>
          )}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <Badge variant="project" value={p.status} size="sm" />,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (p) => <Badge variant="priority" value={p.priority} size="sm" />,
    },
    {
      key: 'progress',
      header: 'Task Progress',
      render: (p) => {
        const total = p.task_count || 0;
        const done = p.completed_task_count || 0;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        return (
          <div className="w-32 flex flex-col gap-1">
            <ProgressBar value={pct} size="sm" showPercentage={false} />
            <span className="text-[10px] text-text-muted font-mono tabular-nums">
              {done}/{total} done ({pct}%)
            </span>
          </div>
        );
      },
    },
    {
      key: 'members',
      header: 'Team',
      render: (p) => (
        <span className="font-mono text-xs text-text-secondary tabular-nums">
          {p.member_count || 1} {p.member_count === 1 ? 'member' : 'members'}
        </span>
      ),
    },
    {
      key: 'dates',
      header: 'Target Date',
      render: (p) => (
        <span className="text-xs text-text-secondary tabular-nums whitespace-nowrap">
          {p.target_date ? formatDate(p.target_date, 'MMM d, yyyy') : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (p) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setProjectToDelete(p)}
              className="p-1.5 rounded-md text-text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
              title="Delete Project"
              aria-label={`Delete project ${p.name}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const projects = data?.items || [];
  const totalPages = data?.pages || 1;
  const totalCount = data?.total || 0;
  const hasFilters = Boolean(search || statusFilter || workspaceFilter);

  const activeProjectsCount = projects.filter((p) => p.status === 'ACTIVE').length;
  const completedProjectsCount = projects.filter((p) => p.status === 'COMPLETED').length;
  const avgProgress =
    projects.length > 0
      ? Math.round(
          projects.reduce((acc, p) => {
            const total = p.task_count || 0;
            const done = p.completed_task_count || 0;
            return acc + (total > 0 ? (done / total) * 100 : 0);
          }, 0) / projects.length
        )
      : 0;

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setWorkspaceFilter('');
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-5 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-text-primary tracking-tight">
              Engineering Projects
            </h1>
            {!isLoading && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold font-mono tabular-nums bg-surface-subtle text-text-secondary border border-border">
                {totalCount}
              </span>
            )}
          </div>
          <p className="text-xs text-text-secondary mt-1">
            Manage hardware, firmware, PCB schematics, and software engineering initiatives.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isAdmin && user?.workspace_name && (
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface-subtle text-text-secondary text-xs border border-border">
              <Building2 className="w-3.5 h-3.5 text-text-muted" />
              <span className="font-medium text-text-primary">{user.workspace_name}</span>
            </div>
          )}
          {isAdmin && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsCreateModalOpen(true)}
            >
              Create Project
            </Button>
          )}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="group bg-surface p-4 rounded-xl border border-border hover:border-border-strong shadow-subtle transition-all flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Total Projects
            </p>
            <p className="text-2xl font-semibold tracking-tight text-text-primary font-mono tabular-nums mt-1">
              {isLoading ? '—' : totalCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-copper-50 border border-copper-200/60 dark:border-copper-700/30 flex items-center justify-center text-copper-700">
            <FolderKanban className="w-4 h-4" />
          </div>
        </div>

        <div className="group bg-surface p-4 rounded-xl border border-border hover:border-border-strong shadow-subtle transition-all flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Active Now
            </p>
            <p className="text-2xl font-semibold tracking-tight text-text-primary font-mono tabular-nums mt-1">
              {isLoading ? '—' : activeProjectsCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-800/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <Activity className="w-4 h-4" />
          </div>
        </div>

        <div className="group bg-surface p-4 rounded-xl border border-border hover:border-border-strong shadow-subtle transition-all flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Completed
            </p>
            <p className="text-2xl font-semibold tracking-tight text-text-primary font-mono tabular-nums mt-1">
              {isLoading ? '—' : completedProjectsCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="group bg-surface p-4 rounded-xl border border-border hover:border-border-strong shadow-subtle transition-all flex items-center justify-between">
          <div className="min-w-0 flex-1 pr-3">
            <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Avg Progress
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <p className="text-2xl font-semibold tracking-tight text-text-primary font-mono tabular-nums">
                {isLoading ? '—' : `${avgProgress}%`}
              </p>
            </div>
            <div className="mt-1.5 w-full">
              <ProgressBar value={avgProgress} size="sm" showPercentage={false} />
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-violet-200/60 dark:border-violet-800/40 flex items-center justify-center text-violet-600 dark:text-violet-400 shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Filter & View Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-surface p-3 border border-border rounded-lg shadow-subtle">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search projects by title..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-surface-subtle border border-border rounded-md text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-copper-500/20 focus:border-copper-600 focus:bg-surface transition-colors"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="h-8 text-xs bg-surface border border-border rounded-md px-2.5 text-text-secondary hover:border-border-strong focus:outline-none focus:ring-2 focus:ring-copper-500/20 focus:border-copper-600 cursor-pointer transition-colors"
          >
            <option value="">All Statuses</option>
            <option value="PLANNING">Planning</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="COMPLETED">Completed</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          {isAdmin && workspaces.length > 0 && (
            <select
              value={workspaceFilter}
              onChange={(e) => {
                setWorkspaceFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by workspace"
              className="h-8 text-xs bg-surface border border-border rounded-md px-2.5 text-text-secondary hover:border-border-strong focus:outline-none focus:ring-2 focus:ring-copper-500/20 focus:border-copper-600 cursor-pointer transition-colors max-w-[190px]"
            >
              <option value="">All Workspaces</option>
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
          )}

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="text-text-muted hover:text-red-600 dark:hover:text-red-400 gap-1 text-xs h-8 px-2"
            >
              <X className="w-3.5 h-3.5" />
              Reset
            </Button>
          )}
        </div>

        {/* Grid vs Table View Switcher */}
        <div className="flex items-center justify-end gap-2 shrink-0">
          <div className="inline-flex items-center gap-0.5 bg-surface-subtle p-1 rounded-lg border border-border">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
                viewMode === 'grid'
                  ? 'bg-surface shadow-subtle text-copper-700 border border-border/60'
                  : 'text-text-muted hover:text-text-primary border border-transparent'
              }`}
              title="Cards Grid View"
              aria-pressed={viewMode === 'grid'}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
                viewMode === 'table'
                  ? 'bg-surface shadow-subtle text-copper-700 border border-border/60'
                  : 'text-text-muted hover:text-text-primary border border-transparent'
              }`}
              title="Table List View"
              aria-pressed={viewMode === 'table'}
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">List</span>
            </button>
          </div>
        </div>
      </div>

      {/* Projects Display: Grid vs Table */}
      {viewMode === 'grid' ? (
        isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-64 rounded-xl border border-border bg-surface p-5 flex flex-col justify-between animate-pulse"
              >
                <div className="space-y-3">
                  <div className="h-24 rounded-lg bg-surface-subtle" />
                  <div className="h-4 w-2/3 rounded bg-surface-subtle" />
                  <div className="h-3 w-full rounded bg-surface-subtle" />
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-border">
                  <div className="h-3 w-20 rounded bg-surface-subtle" />
                  <div className="h-3 w-16 rounded bg-surface-subtle" />
                </div>
              </div>
            ))}
          </div>
        ) : projects.length === 0 ? (
          <EmptyState
            heading="No engineering projects found"
            description={
              hasFilters
                ? 'No projects match your current filters. Try clearing your search or status filter.'
                : 'Get started by initializing your first hardware, PCB, or firmware project.'
            }
            icon={<FolderPlus className="w-10 h-10 text-text-muted" />}
            action={
              hasFilters
                ? { label: 'Reset Filters', onClick: resetFilters }
                : isAdmin
                ? { label: 'Create Project', onClick: () => setIsCreateModalOpen(true) }
                : undefined
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((project) => (
                <ProjectCard3D
                  key={project.id}
                  project={project}
                  onDelete={isAdmin ? (p) => setProjectToDelete(p) : undefined}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t border-border text-xs text-text-secondary">
                <span className="tabular-nums">
                  Page <strong className="text-text-primary">{page}</strong> of{' '}
                  <strong className="text-text-primary">{totalPages}</strong> ({totalCount} projects)
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                  >
                    Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                    rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )
      ) : (
        <Table
          columns={columns}
          data={projects}
          isLoading={isLoading}
          emptyMessage="No engineering projects match the selected criteria."
          emptyIcon={<FolderPlus className="w-8 h-8 text-text-muted" />}
          page={data?.page || 1}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={(newPage) => setPage(newPage)}
          onRowClick={(p) => navigate(`/projects/${p.id}`)}
        />
      )}

      {/* Create Project Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Initialize New Engineering Project"
        description="Establish timeline, scope, objectives, and assign lead hardware/firmware engineers."
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsCreateModalOpen(false)}
              type="button"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              onClick={handleSubmit(handleCreateSubmit)}
              type="button"
            >
              Initialize Project
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(handleCreateSubmit)} className="flex flex-col gap-4">
          <Input
            label="Project Name"
            placeholder="e.g. BMS Battery Management Subsystem v2"
            required
            error={errors.name?.message}
            {...register('name')}
          />

          {isAdmin && workspaces.length > 0 && (
            <Select label="Assign Workspace" {...register('workspace_id')}>
              <option value="">Default Workspace</option>
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </Select>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Status" error={errors.status?.message} {...register('status')}>
              <option value="PLANNING">Planning</option>
              <option value="ACTIVE">Active</option>
              <option value="ON_HOLD">On Hold</option>
            </Select>

            <Select label="Priority" error={errors.priority?.message} {...register('priority')}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DatePicker
              label="Start Date"
              error={errors.start_date?.message}
              {...register('start_date')}
            />
            <DatePicker
              label="Target Date"
              error={errors.target_date?.message}
              {...register('target_date')}
            />
          </div>

          <Textarea
            label="Engineering Description"
            placeholder="High-level hardware/firmware architecture overview..."
            error={errors.description?.message}
            {...register('description')}
          />

          <Textarea
            label="Key Deliverables / Objectives"
            placeholder="Schematic freeze date, gerbers release, prototype bring-up..."
            error={errors.objectives?.message}
            {...register('objectives')}
          />
        </form>
      </Modal>

      {/* Delete Project Confirmation Modal */}
      {isAdmin && (
        <Modal
          isOpen={!!projectToDelete}
          onClose={() => setProjectToDelete(null)}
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
                  This action will permanently delete <strong>{projectToDelete?.name}</strong> along
                  with all associated tasks, deliverables, time entries, and uploaded files. This
                  cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setProjectToDelete(null)}
                disabled={deleteMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={deleteMutation.isPending}
                onClick={() => projectToDelete && deleteMutation.mutate(projectToDelete.id)}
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
