import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FolderKanban, Plus, Search } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/useToast";
import { EditProjectModal, ProjectCard } from "@/pages/DashboardPage";
import { api } from "@/services/api";
import type { Project, ProjectStatus } from "@/types";

const STATUS_FILTERS: { label: string; value: "all" | ProjectStatus }[] = [
  { label: "All", value: "all" },
  { label: "Discovery", value: "discovery" },
  { label: "In Review", value: "specification" },
  { label: "Spec Approved", value: "approved" },
  { label: "Completed", value: "completed" },
];

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const { success, error } = useToast();

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        setProjects(await api.listProjects());
      } catch (err) {
        error("Failed to load projects", err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesStatus = statusFilter === "all" || p.status === statusFilter;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.target_audience.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [projects, query, statusFilter]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            My Projects
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Search, manage, and reopen any of your requirements workspaces.
          </p>
        </div>
        <Link to="/projects/new">
          <Button>
            <Plus className="h-4 w-4" />
            Create Project
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search projects..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setStatusFilter(item.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === item.value
                  ? "bg-brand-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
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
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={projects.length === 0 ? "No projects yet" : "No matching projects"}
          description={
            projects.length === 0
              ? "Create your first project to start an AI discovery interview."
              : "Try adjusting your search query or status filter."
          }
          action={
            projects.length === 0 ? (
              <Link to="/projects/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Start with an idea
                </Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={setEditing}
              onDelete={setDeleting}
            />
          ))}
        </div>
      )}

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
            ? `Permanently delete "${deleting.name}" and all its associated discovery messages, specifications, and documents?`
            : ""
        }
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
