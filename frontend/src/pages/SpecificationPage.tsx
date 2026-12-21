import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  FlaskConical,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { MarkdownView } from "@/components/MarkdownView";
import { AIModeBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { useToast } from "@/hooks/useToast";
import { ProjectLayout } from "@/layouts/ProjectLayout";
import { api } from "@/services/api";
import type { ParsedSpecification, Project, SpecificationRecord } from "@/types";
import { parseSpecification, specificationToMarkdown } from "@/utils/spec";

export function SpecificationPage() {
  const { projectId } = useParams();
  const id = Number(projectId);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { success, error, info } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [record, setRecord] = useState<SpecificationRecord | null>(null);
  const [parsed, setParsed] = useState<ParsedSpecification | null>(null);
  const [rawView, setRawView] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [approving, setApproving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const spec = await api.generateSpecification(id);
      setRecord(spec);
      setParsed(parseSpecification(spec.content));
      setDirty(false);
      setProject((prev) =>
        prev ? { ...prev, has_specification: true, spec_approved: false, status: "specification" } : prev
      );
      success(
        spec.is_demo ? "Demo specification generated" : "Specification generated",
        "Review all 16 sections, edit as needed, and approve when ready."
      );
    } catch (err) {
      error("Could not generate specification", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    if (!id || Number.isNaN(id)) {
      navigate("/dashboard");
      return;
    }
    const load = async () => {
      setLoading(true);
      try {
        const proj = await api.getProject(id);
        setProject(proj);

        const shouldAutoGen = searchParams.get("autogenerate") === "1";
        if (shouldAutoGen) {
          searchParams.delete("autogenerate");
          setSearchParams(searchParams, { replace: true });
        }

        if (proj.has_specification) {
          const spec = await api.getSpecification(id);
          setRecord(spec);
          setParsed(parseSpecification(spec.content));
        } else if (shouldAutoGen) {
          await handleGenerate();
        }
      } catch (err) {
        error("Failed to load project", err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  const updateSummary = (summary: string) => {
    if (!parsed) return;
    setParsed({ ...parsed, summary });
    setDirty(true);
  };

  const updateItemText = (sectionKey: string, itemId: string, text: string) => {
    if (!parsed) return;
    setParsed({
      ...parsed,
      sections: parsed.sections.map((s) =>
        s.key === sectionKey
          ? { ...s, items: s.items.map((it) => (it.id === itemId ? { ...it, text } : it)) }
          : s
      ),
    });
    setDirty(true);
  };

  const toggleItemSource = (sectionKey: string, itemId: string) => {
    if (!parsed) return;
    setParsed({
      ...parsed,
      sections: parsed.sections.map((s) =>
        s.key === sectionKey
          ? {
              ...s,
              items: s.items.map((it) =>
                it.id === itemId
                  ? { ...it, source: it.source === "confirmed" ? "assumption" : "confirmed" }
                  : it
              ),
            }
          : s
      ),
    });
    setDirty(true);
  };

  const addItem = (sectionKey: string) => {
    if (!parsed) return;
    const newId = `${sectionKey}-${Date.now()}`;
    setParsed({
      ...parsed,
      sections: parsed.sections.map((s) =>
        s.key === sectionKey
          ? { ...s, items: [...s.items, { id: newId, text: "", source: "confirmed" }] }
          : s
      ),
    });
    setDirty(true);
  };

  const deleteItem = (sectionKey: string, itemId: string) => {
    if (!parsed) return;
    setParsed({
      ...parsed,
      sections: parsed.sections.map((s) =>
        s.key === sectionKey
          ? { ...s, items: s.items.filter((it) => it.id !== itemId) }
          : s
      ),
    });
    setDirty(true);
  };

  const handleSave = async (): Promise<boolean> => {
    if (!parsed) return false;
    setSaving(true);
    try {
      const cleaned: ParsedSpecification = {
        ...parsed,
        sections: parsed.sections.map((s) => ({
          ...s,
          items: s.items.filter((it) => it.text.trim().length > 0),
        })),
      };
      const updated = await api.updateSpecification(id, JSON.stringify(cleaned, null, 2));
      setRecord(updated);
      setParsed(parseSpecification(updated.content));
      setDirty(false);
      success("Specification saved", "All edits have been saved to the database.");
      return true;
    } catch (err) {
      error("Could not save specification", err instanceof Error ? err.message : "Unknown error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async () => {
    setApproving(true);
    try {
      if (dirty) {
        const ok = await handleSave();
        if (!ok) return;
      }
      const approved = await api.approveSpecification(id);
      setRecord(approved);
      setProject((prev) =>
        prev ? { ...prev, spec_approved: true, status: prev.status === "completed" ? "completed" : "approved" } : prev
      );
      success("Specification approved!", "You can now generate BA documentation and your AI dev prompt.");
      info("Ready for document generation", "Opening Documents & Prompts workspace.");
      navigate(`/projects/${id}/documents`);
    } catch (err) {
      error("Could not approve specification", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setApproving(false);
    }
  };

  if (loading || !project) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <ProjectLayout project={project}>
      {!record || !parsed ? (
        generating ? (
          <Card className="flex min-h-[360px] flex-col items-center justify-center gap-3 p-10 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Synthesizing your 16-section specification...
            </h2>
            <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">
              Distinguishing your confirmed discovery answers from AI-generated assumptions.
            </p>
          </Card>
        ) : (
          <EmptyState
            icon={ClipboardCheck}
            title="No specification generated yet"
            description="Generate a structured 16-section project specification from your project brief and discovery conversation."
            action={
              <Button onClick={handleGenerate}>
                <Sparkles className="h-4 w-4" />
                Generate Specification
              </Button>
            }
          />
        )
      ) : (
        <div className="space-y-5">
          {record.is_demo && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200/90 bg-amber-50/90 px-4 py-3 text-sm text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>DEMO MODE:</strong> This specification was generated deterministically.
                Review, edit, and click the source pill on any item to toggle between Confirmed and
                AI Assumption.
              </span>
            </div>
          )}

          {/* Action Toolbar */}
          <Card className="sticky top-4 z-20 flex flex-wrap items-center justify-between gap-3 p-4 shadow-card">
            <div className="flex flex-wrap items-center gap-2.5">
              <AIModeBadge mode={record.mode} compact />
              {record.approved ? (
                <Badge variant="emerald">
                  <CheckCircle2 className="h-3 w-3" />
                  Approved
                </Badge>
              ) : (
                <Badge variant="purple">Draft — Needs Approval</Badge>
              )}
              {dirty && <Badge variant="amber">Unsaved changes</Badge>}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRawView((v) => !v)}
              >
                <Code2 className="h-3.5 w-3.5" />
                {rawView ? "Edit Mode" : "Markdown Preview"}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleGenerate}
                disabled={generating}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`} />
                Regenerate
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSave}
                disabled={saving || !dirty}
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save Edits
              </Button>
              <Button size="sm" onClick={handleApprove} disabled={approving}>
                {approving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                {record.approved ? "Open Documents" : "Approve & Continue"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>

          {rawView ? (
            <Card className="p-6 sm:p-8">
              <MarkdownView
                content={specificationToMarkdown(parsed, project.name)}
              />
            </Card>
          ) : (
            <div className="space-y-4">
              {/* Summary */}
              <Card className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Executive Summary
                </p>
                <Textarea
                  value={parsed.summary}
                  onChange={(e) => updateSummary(e.target.value)}
                  className="mt-2 min-h-[72px] resize-y font-medium"
                />
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <strong>Confirmed</strong> — from your project details &amp; discovery answers
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    <strong>AI Assumption</strong> — suggested detail (click pill to toggle)
                  </span>
                </div>
              </Card>

              {/* 16 Sections */}
              <div className="grid grid-cols-1 gap-4">
                {parsed.sections.map((section) => (
                  <Card key={section.key} className="p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {section.title}
                      </h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => addItem(section.key)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add item
                      </Button>
                    </div>

                    <div className="space-y-2.5">
                      {section.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:flex-row sm:items-start dark:border-slate-800 dark:bg-slate-950/40"
                        >
                          <button
                            type="button"
                            onClick={() => toggleItemSource(section.key, item.id)}
                            title="Click to toggle Confirmed / AI Assumption"
                            className="shrink-0 self-start"
                          >
                            <Badge
                              variant={item.source === "confirmed" ? "emerald" : "amber"}
                              className="cursor-pointer whitespace-nowrap hover:opacity-85"
                            >
                              {item.source === "confirmed" ? "Confirmed" : "AI Assumption"}
                            </Badge>
                          </button>

                          <Textarea
                            value={item.text}
                            onChange={(e) =>
                              updateItemText(section.key, item.id, e.target.value)
                            }
                            placeholder="Enter requirement..."
                            className="min-h-[42px] flex-1 resize-y bg-white py-2 text-sm dark:bg-slate-900"
                          />

                          <button
                            type="button"
                            onClick={() => deleteItem(section.key, item.id)}
                            className="self-end rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 sm:self-start dark:hover:bg-red-950/40 dark:hover:text-red-400"
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </ProjectLayout>
  );
}
