import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { User, Workspace } from '../../types';
import { Table, Column } from '../../components/ui/Table';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Select } from '../../components/ui/Select';
import { Avatar } from '../../components/ui/Avatar';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatDate } from '../../lib/utils';
import {
  UserPlus,
  Edit2,
  KeyRound,
  UserX,
  UserCheck,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Building2,
  Users,
  FolderOpen,
  Plus,
  Trash2,
  AlertTriangle,
  UserMinus,
  Check,
  ArrowRightLeft,
  Layers,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';

const userSchema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  role: z.enum(['ADMIN', 'PROJECT_MANAGER', 'ENGINEER']),
  password: z.string().optional(),
  workspace_id: z.string().optional(),
});

type UserFormData = z.infer<typeof userSchema>;

const workspaceSchema = z.object({
  name: z.string().min(2, 'Workspace name must be at least 2 characters'),
  description: z.string().optional(),
});

type WorkspaceFormData = z.infer<typeof workspaceSchema>;

export const UsersPage: React.FC = () => {
  const { user: currentUser, switchWorkspace } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'workspaces' ? 'workspaces' : 'users';

  const setActiveTab = (tab: 'users' | 'workspaces') => {
    setSearchParams({ tab });
  };

  // User States
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [toggleConfirmUser, setToggleConfirmUser] = useState<User | null>(null);
  const [resetConfirmUser, setResetConfirmUser] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // Workspace States
  const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState<Workspace | null>(null);
  const [workspaceToDelete, setWorkspaceToDelete] = useState<Workspace | null>(null);
  const [managingMembersWorkspace, setManagingMembersWorkspace] = useState<Workspace | null>(null);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState<string>('');
  const [autoSwitchToCreated, setAutoSwitchToCreated] = useState(true);
  const [isSwitchingWorkspace, setIsSwitchingWorkspace] = useState(false);

  const handleSwitchWorkspace = async (wsId: string | null, wsName: string) => {
    if (isSwitchingWorkspace) return;
    setIsSwitchingWorkspace(true);
    try {
      await switchWorkspace(wsId);
      await queryClient.invalidateQueries();
      toast.success(`Active Workspace: ${wsName}`);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to switch workspace');
    } finally {
      setIsSwitchingWorkspace(false);
    }
  };

  // 1. Fetch Users
  const { data, isLoading } = useQuery({
    queryKey: ['users', { page, search, all_workspaces: true }],
    queryFn: () =>
      api.users.getUsers({
        page,
        page_size: 20,
        search: search || undefined,
        all_workspaces: true,
      }),
  });

  // 2. Fetch all users for member assignment select
  const { data: allUsersData } = useQuery({
    queryKey: ['all-users-lookup'],
    queryFn: () => api.users.getUsers({ page: 1, page_size: 100, all_workspaces: true }),
  });
  const allUsers = allUsersData?.items || [];

  // 3. Fetch Workspaces
  const { data: workspaces = [], isLoading: isLoadingWorkspaces } = useQuery({
    queryKey: ['workspaces'],
    queryFn: () => api.workspaces.getWorkspaces(),
  });

  // 4. Fetch Members of currently selected workspace for management modal
  const { data: currentWsMembers = [], isLoading: isLoadingWsMembers } = useQuery({
    queryKey: ['workspace-members', managingMembersWorkspace?.id],
    queryFn: () => api.workspaces.getWorkspaceMembers(managingMembersWorkspace!.id),
    enabled: !!managingMembersWorkspace,
  });

  const pendingUsers = (data?.items || []).filter((u) => !u.is_active);

  // User form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      full_name: '',
      username: '',
      email: '',
      role: 'ENGINEER',
      password: '',
      workspace_id: '',
    },
  });

  // Workspace form
  const {
    register: registerWorkspace,
    handleSubmit: handleSubmitWorkspace,
    reset: resetWorkspace,
    formState: { errors: workspaceErrors, isSubmitting: isSubmittingWorkspace },
  } = useForm<WorkspaceFormData>({
    resolver: zodResolver(workspaceSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  const openCreateModal = () => {
    setEditingUser(null);
    reset({
      full_name: '',
      username: '',
      email: '',
      role: 'ENGINEER',
      password: '',
      workspace_id: workspaces[0]?.id || '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    reset({
      full_name: u.full_name,
      username: u.username,
      email: u.email,
      role: u.role,
      password: '',
      workspace_id: u.workspace_id || '',
    });
    setIsModalOpen(true);
  };

  const openCreateWorkspaceModal = () => {
    setEditingWorkspace(null);
    resetWorkspace({ name: '', description: '' });
    setIsWorkspaceModalOpen(true);
  };

  const openEditWorkspaceModal = (ws: Workspace) => {
    setEditingWorkspace(ws);
    resetWorkspace({
      name: ws.name,
      description: ws.description || '',
    });
    setIsWorkspaceModalOpen(true);
  };

  // Create User Mutation
  const createMutation = useMutation({
    mutationFn: (userData: UserFormData) => {
      const payload: any = { ...userData };
      if (!payload.workspace_id) delete payload.workspace_id;
      return api.users.createUser(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      setIsModalOpen(false);
      toast.success('User account created successfully');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to create user');
    },
  });

  // Update User Mutation
  const updateMutation = useMutation({
    mutationFn: (userData: UserFormData) => {
      const payload: any = { ...userData };
      if (!payload.password) delete payload.password;
      payload.workspace_id = payload.workspace_id || null;
      return api.users.updateUser(editingUser!.id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      setIsModalOpen(false);
      toast.success('User account updated');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to update user');
    },
  });

  // Approve User Mutation
  const approveMutation = useMutation({
    mutationFn: (userId: string) => api.users.approveUser(userId),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(res.message || 'User approved and activated');
    },
    onError: () => toast.error('Failed to approve user'),
  });

  // Activate / Deactivate Mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async (u: User) => {
      if (u.is_active) {
        await api.users.deactivateUser(u.id);
      } else {
        await api.users.activateUser(u.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setToggleConfirmUser(null);
      toast.success('User status updated');
    },
    onError: () => toast.error('Failed to change user status'),
  });

  // Reset Password Mutation
  const resetPasswordMutation = useMutation({
    mutationFn: (u: User) => api.users.resetPassword(u.id),
    onSuccess: (res: any) => {
      setResetConfirmUser(null);
      toast.success(res.message || 'Password reset instruction sent');
    },
    onError: () => toast.error('Failed to reset password'),
  });

  // Delete User Mutation
  const deleteUserMutation = useMutation({
    mutationFn: (userId: string) => api.users.deleteUser(userId),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['all-users-lookup'] });
      setUserToDelete(null);
      toast.success(res?.message || 'User deleted successfully');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to delete user');
    },
  });

  // Create Workspace Mutation
  const createWorkspaceMutation = useMutation({
    mutationFn: (data: WorkspaceFormData) => api.workspaces.createWorkspace(data),
    onSuccess: async (createdWs) => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      setIsWorkspaceModalOpen(false);
      if (autoSwitchToCreated && createdWs?.id) {
        try {
          await switchWorkspace(createdWs.id);
          await queryClient.invalidateQueries();
          toast.success(`Created & switched into workspace: ${createdWs.name}`);
        } catch {
          toast.success('Workspace created successfully');
        }
      } else {
        toast.success('Workspace created successfully');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to create workspace');
    },
  });

  // Update Workspace Mutation
  const updateWorkspaceMutation = useMutation({
    mutationFn: (data: WorkspaceFormData) =>
      api.workspaces.updateWorkspace(editingWorkspace!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsWorkspaceModalOpen(false);
      toast.success('Workspace updated successfully');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to update workspace');
    },
  });

  // Delete Workspace Mutation
  const deleteWorkspaceMutation = useMutation({
    mutationFn: (id: string) => api.workspaces.deleteWorkspace(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setWorkspaceToDelete(null);
      toast.success('Workspace deleted successfully');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to delete workspace');
    },
  });

  // Assign Member to Workspace Mutation
  const assignMemberMutation = useMutation({
    mutationFn: ({ wsId, userId }: { wsId: string; userId: string }) =>
      api.workspaces.assignMember(wsId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['all-users-lookup'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      setSelectedUserToAssign('');
      toast.success('Member assigned to workspace');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to assign member');
    },
  });

  // Remove Member from Workspace Mutation
  const removeMemberMutation = useMutation({
    mutationFn: ({ wsId, userId }: { wsId: string; userId: string }) =>
      api.workspaces.removeMember(wsId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['all-users-lookup'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast.success('Member removed from workspace');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to remove member');
    },
  });

  const onUserFormSubmit = async (formData: UserFormData) => {
    if (editingUser) {
      await updateMutation.mutateAsync(formData);
    } else {
      await createMutation.mutateAsync(formData);
    }
  };

  const onWorkspaceFormSubmit = async (formData: WorkspaceFormData) => {
    if (editingWorkspace) {
      await updateWorkspaceMutation.mutateAsync(formData);
    } else {
      await createWorkspaceMutation.mutateAsync(formData);
    }
  };

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: 'Full Name',
      render: (u) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={u.full_name} src={u.avatar_url} size="sm" />
          <div className="flex flex-col min-w-0">
            <span className="font-medium text-text-primary text-xs truncate">{u.full_name}</span>
            <span className="font-mono text-[10px] text-text-muted truncate">@{u.username}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (u) => <span className="text-text-secondary text-xs">{u.email}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => <Badge variant="role" value={u.role} size="sm" />,
    },
    {
      key: 'workspace',
      header: 'Assigned Workspace',
      render: (u) => (
        <span className="text-xs text-text-secondary inline-flex items-center">
          {u.workspace_name ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-subtle text-text-primary border border-border font-medium">
              <Building2 className="w-3 h-3 text-copper-600 shrink-0" />
              {u.workspace_name}
            </span>
          ) : (
            <span className="text-text-muted">Unassigned</span>
          )}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
            u.is_active
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50'
              : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/50'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-emerald-500' : 'bg-amber-500'}`}
          />
          {u.is_active ? 'Active' : 'Pending Approval'}
        </span>
      ),
    },
    {
      key: 'last_login',
      header: 'Last Login',
      render: (u) => (
        <span className="text-text-muted text-xs font-mono tabular-nums">
          {u.last_login ? formatDate(u.last_login, 'MMM d, yyyy HH:mm') : 'Never'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (u) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          {!u.is_active && (
            <button
              type="button"
              onClick={() => approveMutation.mutate(u.id)}
              disabled={approveMutation.isPending}
              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-[11px] font-medium inline-flex items-center gap-1 shadow-subtle transition-colors mr-1"
              title="Approve and activate this user"
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>Approve</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => openEditModal(u)}
            className="p-1.5 text-text-muted hover:text-copper-700 hover:bg-surface-hover rounded-md transition-colors"
            title="Edit details"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setResetConfirmUser(u)}
            className="p-1.5 text-text-muted hover:text-amber-600 dark:hover:text-amber-400 hover:bg-surface-hover rounded-md transition-colors"
            title="Reset password"
          >
            <KeyRound className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setToggleConfirmUser(u)}
            className={`p-1.5 rounded-md transition-colors ${
              u.is_active
                ? 'text-text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                : 'text-text-muted hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
            }`}
            title={u.is_active ? 'Deactivate account' : 'Activate account'}
          >
            {u.is_active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
          </button>
          {u.id !== currentUser?.id && (
            <button
              type="button"
              onClick={() => setUserToDelete(u)}
              className="p-1.5 text-text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md transition-colors"
              title="Permanently delete user"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-border">
        <div>
          <h1 className="text-xl font-semibold text-text-primary tracking-tight">
            Organization Administration
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Manage multi-workspace isolation, engineer permissions, and account credentials.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'users' ? (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<UserPlus className="w-4 h-4" />}
              onClick={openCreateModal}
            >
              Add User
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={openCreateWorkspaceModal}
            >
              Create Workspace
            </Button>
          )}
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-1 border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2.5 text-xs font-medium rounded-t-lg transition-colors flex items-center gap-2 border-b-2 -mb-[1px] tabular-nums ${
            activeTab === 'users'
              ? 'border-copper-600 text-copper-700 bg-surface'
              : 'border-transparent text-text-secondary hover:text-text-primary hover:bg-surface-hover/50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Accounts ({data?.total || 0})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('workspaces')}
          className={`px-4 py-2.5 text-xs font-medium rounded-t-lg transition-colors flex items-center gap-2 border-b-2 -mb-[1px] tabular-nums ${
            activeTab === 'workspaces'
              ? 'border-copper-600 text-copper-700 bg-surface'
              : 'border-transparent text-text-secondary hover:text-text-primary hover:bg-surface-hover/50'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Workspaces &amp; Isolation ({workspaces.length})</span>
        </button>
      </div>

      {/* TAB 1: USERS MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="flex flex-col gap-5">
          {pendingUsers.length > 0 && (
            <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 rounded-xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="text-xs font-medium text-text-primary">
                  <strong className="tabular-nums">{pendingUsers.length}</strong>{' '}
                  {pendingUsers.length === 1 ? 'account is' : 'accounts are'} awaiting administrator approval.
                </span>
              </div>
              <span className="text-[11px] font-mono text-amber-800 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-200/70 dark:border-amber-800/50">
                Use Approve action below
              </span>
            </div>
          )}

          {/* Search Filter */}
          <div className="flex items-center justify-between gap-4 bg-surface p-3 border border-border rounded-xl shadow-subtle">
            <div className="relative w-full max-w-sm">
              <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search users by name, username or email..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full h-8 pl-9 pr-3 text-xs bg-surface-subtle border border-border rounded-md text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-copper-500/20 focus:border-copper-600 focus:bg-surface transition-colors"
              />
            </div>
          </div>

          <Table
            columns={columns}
            data={data?.items || []}
            isLoading={isLoading}
            emptyMessage="No users match your search query."
            page={data?.page || 1}
            totalPages={data?.pages || 1}
            totalCount={data?.total || 0}
            onPageChange={(newPage) => setPage(newPage)}
          />
        </div>
      )}

      {/* TAB 2: WORKSPACES MANAGEMENT */}
      {activeTab === 'workspaces' && (
        <div className="flex flex-col gap-5">
          {/* Active Workspace Banner */}
          <div className="bg-surface border border-border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-subtle">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-copper-50 border border-copper-200/60 dark:border-copper-500/30 flex items-center justify-center text-copper-700 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-text-primary">
                    Current Active Workspace:
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-copper-50 text-copper-800 border border-copper-200/60 dark:border-copper-500/30">
                    {currentUser?.workspace_name || 'All Workspaces (Admin Overview)'}
                  </span>
                </div>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  {currentUser?.workspace_id
                    ? 'Dashboard metrics, project lists, and task views are scoped to this active workspace.'
                    : 'Viewing consolidated engineering data across all workspaces.'}
                </p>
              </div>
            </div>

            {currentUser?.workspace_id && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Layers className="w-3.5 h-3.5" />}
                onClick={() => handleSwitchWorkspace(null, 'All Workspaces (Global)')}
                disabled={isSwitchingWorkspace}
                className="shrink-0"
              >
                Switch to All Workspaces
              </Button>
            )}
          </div>

          <div className="bg-surface-subtle/60 border border-border rounded-xl p-4 text-xs text-text-secondary flex flex-col gap-1">
            <span className="font-semibold text-text-primary flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-copper-600" />
              Workspace Access Control Policy
            </span>
            <p className="leading-relaxed">
              Administrators can switch between workspaces or inspect company-wide data. Engineers and project managers are strictly scoped to their assigned workspace and projects.
            </p>
          </div>

          {isLoadingWorkspaces ? (
            <div className="py-12 flex justify-center items-center">
              <Building2 className="w-8 h-8 text-copper-600 animate-pulse" />
            </div>
          ) : workspaces.length === 0 ? (
            <EmptyState
              heading="No workspaces configured"
              description="Create a workspace to organize engineering initiatives and assign team members."
              icon={<Building2 className="w-5 h-5 text-text-muted" />}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {workspaces.map((ws) => {
                const isActiveWorkspace = currentUser?.workspace_id === ws.id;
                return (
                  <div
                    key={ws.id}
                    className={`bg-surface border rounded-xl p-5 shadow-subtle flex flex-col justify-between gap-4 transition-all ${
                      isActiveWorkspace
                        ? 'border-copper-600 ring-2 ring-copper-500/20'
                        : 'border-border hover:border-border-strong'
                    }`}
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                              isActiveWorkspace
                                ? 'bg-copper-600 text-white border-copper-700'
                                : 'bg-copper-50 text-copper-700 border-copper-200/60 dark:border-copper-500/30'
                            }`}
                          >
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-semibold text-text-primary leading-tight truncate">
                                {ws.name}
                              </h3>
                              {isActiveWorkspace && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 text-[10px] font-semibold inline-flex items-center gap-0.5 shrink-0">
                                  <Check className="w-2.5 h-2.5" /> Active
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-text-muted font-mono tabular-nums">
                              Created {formatDate(ws.created_at, 'MMM d, yyyy')}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditWorkspaceModal(ws)}
                            className="p-1.5 rounded-md text-text-muted hover:text-copper-700 hover:bg-surface-hover transition-colors"
                            title="Edit workspace"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setWorkspaceToDelete(ws)}
                            disabled={workspaces.length <= 1}
                            className={`p-1.5 rounded-md transition-colors ${
                              workspaces.length <= 1
                                ? 'text-text-muted/30 cursor-not-allowed'
                                : 'text-text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                            }`}
                            title={
                              workspaces.length <= 1
                                ? 'Cannot delete the only workspace'
                                : 'Delete workspace'
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed min-h-[32px]">
                        {ws.description || 'No description provided for this engineering workspace.'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="flex items-center gap-1 font-mono text-[11px] text-text-secondary">
                          <FolderOpen className="w-3.5 h-3.5 text-copper-600" />
                          <strong className="text-text-primary">{ws.project_count}</strong>
                        </span>
                        <span className="flex items-center gap-1 font-mono text-[11px] text-text-secondary">
                          <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <strong className="text-text-primary">{ws.member_count}</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!isActiveWorkspace && (
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<ArrowRightLeft className="w-3 h-3" />}
                            onClick={() => handleSwitchWorkspace(ws.id, ws.name)}
                            disabled={isSwitchingWorkspace}
                            className="text-[11px] h-7 px-2.5"
                          >
                            Switch
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setManagingMembersWorkspace(ws)}
                          className="text-[11px] h-7 px-2"
                        >
                          Team
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: Create / Edit User */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingUser ? 'Edit User Details & Workspace' : 'Provision New Engineering User'}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              onClick={handleSubmit(onUserFormSubmit)}
            >
              {editingUser ? 'Save Changes' : 'Create User'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(onUserFormSubmit)} className="flex flex-col gap-4">
          <Input
            label="Full Name"
            placeholder="e.g. Alex Engineer"
            required
            error={errors.full_name?.message}
            {...register('full_name')}
          />

          <Input
            label="Username"
            placeholder="e.g. alex_eng"
            required
            error={errors.username?.message}
            {...register('username')}
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="engineer@company.com"
            required
            error={errors.email?.message}
            {...register('email')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Role Assignment" error={errors.role?.message} {...register('role')}>
              <option value="ENGINEER" className="bg-surface text-text-primary">
                Engineer
              </option>
              <option value="PROJECT_MANAGER" className="bg-surface text-text-primary">
                Project Manager
              </option>
              <option value="ADMIN" className="bg-surface text-text-primary">
                System Administrator
              </option>
            </Select>

            <Select
              label="Assigned Workspace"
              error={errors.workspace_id?.message}
              {...register('workspace_id')}
            >
              <option value="" className="bg-surface text-text-primary">
                No Workspace
              </option>
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id} className="bg-surface text-text-primary">
                  {ws.name}
                </option>
              ))}
            </Select>
          </div>

          {!editingUser && (
            <Input
              label="Initial Password"
              type="password"
              placeholder="Minimum 8 characters"
              required
              error={errors.password?.message}
              {...register('password')}
            />
          )}
        </form>
      </Modal>

      {/* MODAL 2: Create / Edit Workspace */}
      <Modal
        isOpen={isWorkspaceModalOpen}
        onClose={() => setIsWorkspaceModalOpen(false)}
        title={editingWorkspace ? 'Edit Workspace' : 'Create New Workspace'}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setIsWorkspaceModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isSubmittingWorkspace}
              onClick={handleSubmitWorkspace(onWorkspaceFormSubmit)}
            >
              {editingWorkspace ? 'Save Changes' : 'Create Workspace'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmitWorkspace(onWorkspaceFormSubmit)} className="flex flex-col gap-4">
          <Input
            label="Workspace Name"
            placeholder="e.g. Battery Management & Firmware"
            required
            error={workspaceErrors.name?.message}
            {...registerWorkspace('name')}
          />

          <Textarea
            label="Workspace Description"
            placeholder="Description of engineering teams and project scope..."
            error={workspaceErrors.description?.message}
            {...registerWorkspace('description')}
          />

          {!editingWorkspace && (
            <label
              htmlFor="autoSwitch"
              className="flex items-center gap-2 pt-2 border-t border-border text-xs text-text-secondary cursor-pointer select-none font-medium"
            >
              <input
                type="checkbox"
                id="autoSwitch"
                checked={autoSwitchToCreated}
                onChange={(e) => setAutoSwitchToCreated(e.target.checked)}
                className="rounded border-border-strong text-copper-600 focus:ring-copper-500 cursor-pointer"
              />
              Switch into this workspace immediately after creation
            </label>
          )}
        </form>
      </Modal>

      {/* MODAL 3: Manage Workspace Members */}
      <Modal
        isOpen={!!managingMembersWorkspace}
        onClose={() => {
          setManagingMembersWorkspace(null);
          setSelectedUserToAssign('');
        }}
        title={`Manage Members: ${managingMembersWorkspace?.name}`}
        size="lg"
      >
        <div className="flex flex-col gap-5">
          <div className="p-3.5 bg-surface-subtle border border-border rounded-xl flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <Select
                label={`Assign user to ${managingMembersWorkspace?.name || 'workspace'}`}
                value={selectedUserToAssign}
                onChange={(e) => setSelectedUserToAssign(e.target.value)}
              >
                <option value="" className="bg-surface text-text-primary">
                  Select an engineer or manager...
                </option>
                {allUsers
                  .filter((u) => u.workspace_id !== managingMembersWorkspace?.id)
                  .map((u) => (
                    <option key={u.id} value={u.id} className="bg-surface text-text-primary">
                      {u.full_name} ({u.role.toLowerCase()}) —{' '}
                      {u.workspace_name ? `in ${u.workspace_name}` : 'Unassigned'}
                    </option>
                  ))}
              </Select>
            </div>

            <Button
              variant="primary"
              size="sm"
              disabled={!selectedUserToAssign}
              isLoading={assignMemberMutation.isPending}
              onClick={() => {
                if (selectedUserToAssign && managingMembersWorkspace) {
                  assignMemberMutation.mutate({
                    wsId: managingMembersWorkspace.id,
                    userId: selectedUserToAssign,
                  });
                }
              }}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Assign
            </Button>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-text-secondary mb-2.5 tabular-nums">
              Assigned Members ({currentWsMembers.length})
            </h4>

            {isLoadingWsMembers ? (
              <div className="py-6 flex justify-center">
                <Clock className="w-5 h-5 text-copper-600 animate-spin" />
              </div>
            ) : currentWsMembers.length === 0 ? (
              <p className="text-xs text-text-muted py-6 text-center bg-surface-subtle/50 border border-dashed border-border rounded-xl">
                No members currently assigned to this workspace.
              </p>
            ) : (
              <div className="border border-border rounded-xl divide-y divide-border max-h-64 overflow-y-auto bg-surface">
                {currentWsMembers.map((member) => (
                  <div
                    key={member.id}
                    className="p-3 flex items-center justify-between gap-3 hover:bg-surface-hover/50 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={member.full_name} src={member.avatar_url} size="sm" />
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-semibold text-text-primary leading-tight truncate">
                          {member.full_name}
                        </span>
                        <span className="text-[10px] text-text-muted font-mono truncate">
                          {member.email} · {member.role.toLowerCase()}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (managingMembersWorkspace) {
                          removeMemberMutation.mutate({
                            wsId: managingMembersWorkspace.id,
                            userId: member.id,
                          });
                        }
                      }}
                      disabled={removeMemberMutation.isPending}
                      className="px-2 py-1 text-[11px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md border border-red-200 dark:border-red-900/60 transition-colors inline-flex items-center gap-1 shrink-0"
                      title="Remove from this workspace"
                    >
                      <UserMinus className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* MODAL 4: Delete Workspace Confirmation */}
      <Modal
        isOpen={!!workspaceToDelete}
        onClose={() => setWorkspaceToDelete(null)}
        title="Delete Workspace"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 p-3.5 bg-red-50 dark:bg-red-950/25 border border-red-200 dark:border-red-900/60 rounded-xl text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="w-5 h-5 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
            <div>
              <p className="font-semibold text-red-900 dark:text-red-200">
                Are you sure you want to delete this workspace?
              </p>
              <p className="mt-1 leading-relaxed">
                Deleting <strong>{workspaceToDelete?.name}</strong> will reassign existing team members to another available workspace.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setWorkspaceToDelete(null)}
              disabled={deleteWorkspaceMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={deleteWorkspaceMutation.isPending}
              onClick={() =>
                workspaceToDelete && deleteWorkspaceMutation.mutate(workspaceToDelete.id)
              }
            >
              Delete Workspace
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirm Status Change Dialog */}
      <ConfirmDialog
        isOpen={!!toggleConfirmUser}
        title={toggleConfirmUser?.is_active ? 'Deactivate User Account' : 'Activate User Account'}
        message={`Are you sure you want to ${
          toggleConfirmUser?.is_active ? 'deactivate' : 'activate'
        } ${toggleConfirmUser?.full_name}?`}
        confirmLabel={toggleConfirmUser?.is_active ? 'Deactivate' : 'Activate'}
        variant={toggleConfirmUser?.is_active ? 'danger' : 'primary'}
        onConfirm={() => toggleConfirmUser && toggleStatusMutation.mutate(toggleConfirmUser)}
        onClose={() => setToggleConfirmUser(null)}
      />

      {/* Confirm Password Reset Dialog */}
      <ConfirmDialog
        isOpen={!!resetConfirmUser}
        title="Reset Password"
        message={`Generate a new temporary password for ${resetConfirmUser?.full_name}?`}
        confirmLabel="Reset Password"
        variant="primary"
        onConfirm={() => resetConfirmUser && resetPasswordMutation.mutate(resetConfirmUser)}
        onClose={() => setResetConfirmUser(null)}
      />

      {/* Confirm Permanent Delete User Dialog */}
      <ConfirmDialog
        isOpen={!!userToDelete}
        title="Permanently Delete User"
        message={`Are you sure you want to permanently delete "${
          userToDelete?.full_name || userToDelete?.username
        }" (${userToDelete?.email})? Assigned tasks will be unassigned and projects preserved.`}
        confirmLabel="Delete User"
        variant="danger"
        onConfirm={() => userToDelete && deleteUserMutation.mutate(userToDelete.id)}
        onClose={() => setUserToDelete(null)}
      />
    </div>
  );
};

export default UsersPage;
