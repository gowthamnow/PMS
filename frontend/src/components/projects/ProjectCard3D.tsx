import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Project } from '../../types';
import { Badge } from '../ui/Badge';
import { ProgressBar } from '../ui/ProgressBar';
import { Avatar } from '../ui/Avatar';
import { formatDate } from '../../lib/utils';
import { api } from '../../lib/api';
import {
  Calendar,
  ArrowUpRight,
  Camera,
  Trash2,
  Building2,
  Users,
  Cpu,
} from 'lucide-react';
import toast from 'react-hot-toast';

type CardStyle = '3d' | 'flat' | 'glass';

const COVER_GRADIENTS = [
  'from-slate-950 via-slate-900 to-amber-950',
  'from-slate-950 via-blue-950 to-indigo-950',
  'from-slate-950 via-emerald-950 to-teal-950',
  'from-slate-950 via-purple-950 to-fuchsia-950',
  'from-slate-950 via-cyan-950 to-sky-950',
  'from-slate-950 via-rose-950 to-slate-900',
];

const getCoverGradient = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return COVER_GRADIENTS[hash % COVER_GRADIENTS.length];
};

const getCardStyle = (): CardStyle => {
  const val = localStorage.getItem('pms_card_style');
  if (val === 'flat' || val === 'glass' || val === '3d') return val;
  return '3d';
};

interface ProjectCard3DProps {
  project: Project;
  onDelete?: (project: Project) => void;
}

export const ProjectCard3D: React.FC<ProjectCard3DProps> = ({ project, onDelete }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [cardStyle, setCardStyle] = useState<CardStyle>(getCardStyle);

  useEffect(() => {
    const handleStyleChange = () => {
      setCardStyle(getCardStyle());
    };
    window.addEventListener('pms_style_change', handleStyleChange);
    return () => window.removeEventListener('pms_style_change', handleStyleChange);
  }, []);

  const coverGradient = getCoverGradient(project.name);

  const cardSurfaceClass =
    cardStyle === 'glass'
      ? 'backdrop-blur-md bg-surface/80 dark:bg-slate-900/60 border-border/80 shadow-card hover:shadow-elevated hover:border-border-strong hover:-translate-y-0.5'
      : cardStyle === 'flat'
      ? 'bg-surface border-border shadow-none hover:border-border-strong'
      : 'bg-surface border-border shadow-card hover:shadow-elevated hover:border-border-strong hover:-translate-y-0.5';

  const total = project.task_count || 0;
  const done = project.completed_task_count || 0;
  const progressPct = total > 0 ? Math.round((done / total) * 100) : 0;

  const handleImageClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Project image must be under 10MB.');
      return;
    }

    try {
      setIsUploading(true);
      await api.projects.uploadProjectImage(project.id, file);
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project cover updated');
    } catch {
      toast.error('Failed to update project image');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div
      onClick={() => navigate(`/projects/${project.id}`)}
      className={`group relative flex flex-col justify-between rounded-xl border transition-all duration-200 cursor-pointer overflow-hidden ${cardSurfaceClass}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
        onClick={(e) => e.stopPropagation()}
      />

      {/* Cover Area */}
      <div className="relative w-full h-32 bg-slate-900 overflow-hidden">
        {project.image_url ? (
          <img
            src={project.image_url}
            alt={project.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${coverGradient} flex items-center justify-center relative overflow-hidden`}
          >
            <div
              className="absolute inset-0 opacity-[0.18]"
              style={{
                backgroundImage: 'radial-gradient(circle at 1px 1px, #F1F5F9 1px, transparent 0)',
                backgroundSize: '18px 18px',
              }}
            />
            <div className="absolute -bottom-8 -right-8 w-28 h-28 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            <div className="relative z-10 w-10 h-10 rounded-xl bg-white/10 border border-white/20 backdrop-blur-sm flex items-center justify-center text-white/90 shadow-sm">
              <Cpu className="w-5 h-5" />
            </div>
          </div>
        )}

        {/* Top gradient scrim for badge readability */}
        <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />

        {/* Status & Priority */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <Badge variant="project" value={project.status} size="sm" dot />
          <Badge variant="priority" value={project.priority} size="sm" />
        </div>

        {/* Actions */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(project);
              }}
              className="w-7 h-7 rounded-md bg-black/50 backdrop-blur-sm flex items-center justify-center text-white/90 hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
              title="Delete project"
              aria-label="Delete project"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <div className="w-7 h-7 rounded-md bg-black/50 backdrop-blur-sm flex items-center justify-center text-white/90 group-hover:bg-copper-600 transition-colors">
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Upload Cover Button (shown on hover) */}
        <button
          type="button"
          onClick={handleImageClick}
          disabled={isUploading}
          className="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-black/60 hover:bg-black/80 backdrop-blur-sm text-white text-[11px] font-medium flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity border border-white/15"
        >
          <Camera className="w-3 h-3" />
          <span>{isUploading ? 'Saving...' : project.image_url ? 'Change cover' : 'Add cover'}</span>
        </button>
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[14px] font-semibold text-text-primary group-hover:text-copper-600 transition-colors line-clamp-1">
              {project.name}
            </h3>
          </div>
          {project.workspace_name && (
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-text-muted">
              <Building2 className="w-3 h-3" />
              <span className="truncate">{project.workspace_name}</span>
            </div>
          )}
          <p className="text-xs text-text-secondary mt-2 line-clamp-2 leading-relaxed">
            {project.description || project.objectives || 'No description provided yet.'}
          </p>
        </div>

        {/* Progress */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-text-muted font-medium">Progress</span>
            <span className="font-mono font-semibold text-text-primary tabular-nums">
              {progressPct}%
            </span>
          </div>
          <ProgressBar value={progressPct} size="sm" showPercentage={false} />
          <div className="flex items-center justify-between text-[11px] text-text-muted tabular-nums">
            <span>{done} / {total} tasks done</span>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-border flex items-center justify-between text-[11px] text-text-muted">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {project.target_date ? formatDate(project.target_date, 'MMM d, yyyy') : 'No target'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 tabular-nums">
            <Users className="w-3.5 h-3.5" />
            <span>{project.member_count || 1}</span>
            <Avatar name={project.name} size="xs" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectCard3D;
