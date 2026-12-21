import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { ProjectStatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useToast } from "@/hooks/useToast";
import { formatRelativeDate } from "@/lib/utils";
import { api } from "@/services/api";
import type { Project } from "@/types";

export function ProjectCard({
  project,
  onEdit,
  onDelete,
}: {
  project: Project;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}) {
  const navigate = useNavigate();

  const targetRoute =
    project.status === "completed" || project.spec_approved
      ? `/projects/${project.id}/documents`
      : project.has_specification
      ? `/projects/${project.id}/specification`
      : `/projects/${project.id}/discovery`;

  return (
    <Card className="group flex flex-col justify-between p-5 transition-all hover:border-brand-300 hover:shadow-card dark:hover:border-brand-700">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3
              onClick={() => navigate(targetRoute)}
              className="cursor-pointer truncate text-base font-semibold text-slate-900 transition-colors group-hover:text-brand-600 dark:text-slate-100 dark:group-hover:text-sky-400"
            >
              {project.name}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Updated {formatRelativeDate(project.updated_at)}
            </p>
          </div>
          <ProjectStatusBadge status={project.status} />
        </div>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {project.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>{project.message_count} messages</span>
          <span>•</span>
          <span>{project.has_specification ? (project.spec_approved ? "Spec approved" : "Spec draft") : "No spec yet"}</span>
          <span>•</span>
          <span>{project.document_count}/2 docs</span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-slate-800">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(project)}
            aria-label={`Edit ${project.name}`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
            onClick={() => onDelete(project)}
            aria-label={`Delete ${project.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>

        <Link to={targetRoute}>
          <Button variant="soft" size="sm">
            Open
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>
    </Card>
  );
}

export function EditProjectModal({
  project,
  onClose,
  onSaved,
}: {
  project: Project | null;
  onClose: () => void;
  onSaved: (updated: Project) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [problem, setProblem] = useState("");
  const [audience, setAudience] = useState("");
  const [stack, setStack] = useState("");
  const [saving, setSaving] = useState(false);
  const { success, error } = useToast();

  useEffect(() => {
    if (project) {
      setName(project.name);
      setDescription(project.description);
      setProblem(project.problem_statement);
      setAudience(project.target_audience);
      setStack(project.preferred_stack);
    }
  }, [project]);

  if (!project) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || description.trim().length < 10) {
      error("Validation error", "Name (min 2 chars) and description (min 10 chars) are required.");
      return;
    }
    setSaving(true);
    try {
      const updated = await api.updateProject(project.id, {
        name: name.trim(),
        description: description.trim(),
        problem_statement: problem.trim(),
        target_audience: audience.trim(),
        preferred_stack: stack.trim(),
      });
      success("Project updated", `"${updated.name}" has been saved.`);
      onSaved(updated);
      onClose();
    } catch (err) {
      error("Could not update project", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            Edit Project
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <Label htmlFor="edit-name">Project name</Label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5"
              required
            />
          </div>
          <div>
            <Label htmlFor="edit-desc">Idea description</Label>
            <Textarea
              id="edit-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 min-h-[80px]"
              required
            />
          </div>
          <div>
            <Label htmlFor="edit-problem">Problem being solved</Label>
            <Textarea
              id="edit-problem"
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              className="mt-1.5 min-h-[70px]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="edit-audience">Target audience</Label>
              <Input
                id="edit-audience"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="edit-stack">Preferred tech stack</Label>
              <Input
                id="edit-stack"
                value={stack}
                onChange={(e) => setStack(e.target.value)}
                className="mt-1.5"
                placeholder="Optional"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const { success, error } = useToast();

  const loadProjects = async () => {
    setLoading(true);
    try {
      const data = await api.listProjects();
      setProjects(data);
    } catch (err) {
      error("Failed to load projects", err instanceof Error ? err.message : "Backend unavailable");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProjects();
  }, []);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await api.deleteProject(deleting.id);
      setProjects((prev) => prev.filter((p) => p.id !== deleting.id));
      success("Project deleted", `"${deleting.name}" has been removed.`);
      setDeleting(null);
    } catch (err) {
      error("Could not delete project", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setDeleteLoading(false);
    }
  };

  const totalCount = projects.length;
  const completedCount = projects.filter((p) => p.status === "completed").length;
  const recentlyUpdatedCount = projects.filter(
    (p) => Date.now() - new Date(p.updated_at).getTime() < 7 * 24 * 60 * 60 * 1000
  ).length;
  const recentProjects = projects.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Welcome to Promptly
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Turn your ideas into structured requirements, formal BA documentation, and build-ready
            AI prompts.
          </p>
        </div>
        <Link to="/projects/new">
          <Button>
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Total Projects
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/70 dark:text-sky-400">
              <FolderKanban className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {totalCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Saved persistently in the database
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Recently Updated
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {recentlyUpdatedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Active within the last 7 days
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Completed Projects
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {completedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Both BA doc &amp; build prompt ready
          </p>
        </Card>
      </div>

      {/* Recent Projects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Recent Projects
          </h2>
          {projects.length > 0 && (
            <Link
              to="/projects"
              className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-sky-400"
            >
              View all ({projects.length})
            </Link>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : recentProjects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description="Start by describing an app or product idea in plain English. Promptly will interview you, structure your requirements, and generate professional documentation."
            action={
              <Link to="/projects/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Create your first project
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recentProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onEdit={setEditing}
                onDelete={setDeleting}
              />
            ))}
          </div>
        )}
      </section>

      <EditProjectModal
        project={editing}
        onClose={() => setEditing(null)}
        onSaved={(updated) =>
          setProjects((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p))
          )
        }
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete project?"
        description={
          deleting
            ? `This will permanently delete "${deleting.name}" along with its discovery messages, specification, and generated documents.`
            : ""
        }
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
