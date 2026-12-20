import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileCode2,
  MessageSquareText,
} from "lucide-react";
import { ProjectStatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";

interface ProjectLayoutProps {
  project: Project;
  children: React.ReactNode;
}

export function ProjectLayout({ project, children }: ProjectLayoutProps) {
  const location = useLocation();
  const base = `/projects/${project.id}`;

  const steps = [
    {
      to: `${base}/discovery`,
      label: "1. AI Discovery",
      icon: MessageSquareText,
      active: location.pathname.includes("/discovery"),
      done: project.has_specification || project.status !== "discovery",
    },
    {
      to: `${base}/specification`,
      label: "2. Specification Review",
      icon: ClipboardCheck,
      active: location.pathname.includes("/specification"),
      done: project.spec_approved,
    },
    {
      to: `${base}/documents`,
      label: "3. Documents & Prompts",
      icon: FileCode2,
      active: location.pathname.includes("/documents"),
      done: project.status === "completed",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-subtle dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <Link
              to="/dashboard"
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-brand-600 dark:text-slate-400 dark:hover:text-sky-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                {project.name}
              </h1>
              <ProjectStatusBadge status={project.status} />
            </div>
            <p className="mt-1 line-clamp-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              {project.description}
            </p>
          </div>
        </div>

        {/* Workflow Stepper */}
        <div className="mt-5 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-3 dark:border-slate-800">
          {steps.map(({ to, label, icon: Icon, active, done }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all",
                active
                  ? "border-brand-300 bg-brand-50 text-brand-700 shadow-sm dark:border-brand-700 dark:bg-brand-950/70 dark:text-sky-300"
                  : done
                  ? "border-emerald-200/80 bg-emerald-50/50 text-emerald-800 hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:text-emerald-300"
                  : "border-slate-200/80 bg-slate-50/70 text-slate-600 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
              )}
            >
              {done && !active ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Icon className="h-4 w-4 shrink-0" />
              )}
              <span className="truncate">{label}</span>
            </Link>
          ))}
        </div>
      </div>

      {children}
    </div>
  );
}
