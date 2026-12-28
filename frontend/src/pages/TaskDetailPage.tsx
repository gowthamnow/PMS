import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { TaskDetail } from '../components/tasks/TaskDetail';
import { TaskModal, TaskFormData } from '../components/tasks/TaskModal';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

export const TaskDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const { data: task } = useQuery({
    queryKey: ['tasks', id],
    queryFn: () => api.tasks.getTask(id!),
    enabled: !!id,
  });

  const { data: projectsData } = useQuery({
    queryKey: ['projects', { page: 1, page_size: 50 }],
    queryFn: () => api.projects.getProjects({ page: 1, page_size: 50 }),
  });

  const { data: usersData } = useQuery({
    queryKey: ['users', { page: 1, page_size: 50 }],
    queryFn: () => api.users.getUsers(1, 50),
  });

  const updateMutation = useMutation({
    mutationFn: (data: TaskFormData) => api.tasks.updateTask(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setIsEditModalOpen(false);
      toast.success('Task updated');
    },
    onError: () => toast.error('Failed to update task'),
  });

  if (!id) return null;

  const formattedTaskCode = `#ENG-${
    task?.task_number ? task.task_number.toString().padStart(3, '0') : id.slice(0, 6)
  }`;

  return (
    <div className="flex flex-col gap-5 animate-fade-in">
      {/* Breadcrumb Header */}
      <div className="flex items-center gap-2.5 pb-3 border-b border-border">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-1.5 rounded-md border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors"
          title="Go back"
          aria-label="Go back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-text-secondary min-w-0"
        >
          {task?.project ? (
            <Link
              to={`/projects/${task.project_id}`}
              className="hover:text-copper-700 font-medium transition-colors truncate max-w-[240px]"
            >
              {task.project.name}
            </Link>
          ) : (
            <Link to="/tasks" className="hover:text-copper-700 font-medium transition-colors">
              Tasks
            </Link>
          )}
          <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0" />
          <span className="font-mono tabular-nums text-text-primary font-semibold px-1.5 py-0.5 rounded bg-surface-subtle border border-border">
            {formattedTaskCode}
          </span>
        </nav>
      </div>

      {/* Task Detail Card */}
      <TaskDetail
        taskId={id}
        onEdit={() => setIsEditModalOpen(true)}
        onClose={() => navigate(-1)}
      />

      {/* Edit Modal */}
      {task && (
        <TaskModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          task={task}
          projects={projectsData?.items || []}
          users={usersData?.items || []}
          onSubmit={async (data) => {
            await updateMutation.mutateAsync(data);
          }}
        />
      )}
    </div>
  );
};
