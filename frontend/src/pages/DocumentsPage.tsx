import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Check,
  ClipboardCheck,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileText,
  FlaskConical,
  Loader2,
  Pencil,
  RefreshCw,
  Save,
  Sparkles,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { MarkdownView } from "@/components/MarkdownView";
import { AIModeBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useToast } from "@/hooks/useToast";
import { ProjectLayout } from "@/layouts/ProjectLayout";
import { cn, formatRelativeDate, slugify } from "@/lib/utils";
import { api } from "@/services/api";
import type { DocumentRecord, DocumentType, Project } from "@/types";
import { copyToClipboard, downloadTextFile, markdownToPlainText } from "@/utils/export";

export function DocumentsPage() {
  const { projectId } = useParams();
  const id = Number(projectId);
  const navigate = useNavigate();
  const { success, error } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<Record<DocumentType, DocumentRecord | null>>({
    ba_doc: null,
    dev_prompt: null,
  });
  const [activeTab, setActiveTab] = useState<DocumentType>("ba_doc");
  const [viewMode, setViewMode] = useState<Record<DocumentType, "preview" | "edit">>({
    ba_doc: "preview",
    dev_prompt: "preview",
  });
  const [drafts, setDrafts] = useState<Record<DocumentType, string>>({
    ba_doc: "",
    dev_prompt: "",
  });
  const [stackOverride, setStackOverride] = useState("");
  const [loading, setLoading] = useState(true);
  const [generatingType, setGeneratingType] = useState<DocumentType | null>(null);
  const [savingType, setSavingType] = useState<DocumentType | null>(null);
  const [copiedType, setCopiedType] = useState<DocumentType | null>(null);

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
        setStackOverride(proj.preferred_stack || "");
        const map: Record<DocumentType, DocumentRecord | null> = {
          ba_doc: null,
          dev_prompt: null,
        };
        const draftMap: Record<DocumentType, string> = {
          ba_doc: "",
          dev_prompt: "",
        };
        for (const d of proj.documents) {
          if (d.document_type === "ba_doc" || d.document_type === "dev_prompt") {
            map[d.document_type] = d;
            draftMap[d.document_type] = d.content;
          }
        }
        setDocuments(map);
        setDrafts(draftMap);
      } catch (err) {
        error("Failed to load workspace", err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  const activeDoc = documents[activeTab];
  const activeDraft = drafts[activeTab];
  const isDirty = Boolean(activeDoc && activeDraft !== activeDoc.content);

  const handleGenerate = async (docType: DocumentType) => {
    setGeneratingType(docType);
    try {
      const doc = await api.generateDocument(
        id,
        docType,
        docType === "dev_prompt" ? stackOverride.trim() || undefined : undefined
      );
      setDocuments((prev) => ({ ...prev, [docType]: doc }));
      setDrafts((prev) => ({ ...prev, [docType]: doc.content }));
      setViewMode((prev) => ({ ...prev, [docType]: "preview" }));
      setProject((prev) => {
        if (!prev) return prev;
        const otherType: DocumentType = docType === "ba_doc" ? "dev_prompt" : "ba_doc";
        const bothDone = Boolean(documents[otherType]);
        return {
          ...prev,
          preferred_stack:
            docType === "dev_prompt" && stackOverride.trim()
              ? stackOverride.trim()
              : prev.preferred_stack,
          document_count: bothDone ? 2 : 1,
          status: bothDone ? "completed" : prev.status,
        };
      });
      success(
        docType === "ba_doc" ? "BA Documentation ready!" : "AI Development Prompt ready!",
        doc.is_demo
          ? "Generated in DEMO MODE from your approved specification."
          : "Generated with Google Gemini from your approved specification."
      );
    } catch (err) {
      error("Could not generate document", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setGeneratingType(null);
    }
  };

  const handleSave = async (docType: DocumentType) => {
    const content = drafts[docType].trim();
    if (content.length < 10) {
      error("Document too short", "Please enter at least 10 characters before saving.");
      return;
    }
    setSavingType(docType);
    try {
      const updated = await api.updateDocument(id, docType, drafts[docType]);
      setDocuments((prev) => ({ ...prev, [docType]: updated }));
      setDrafts((prev) => ({ ...prev, [docType]: updated.content }));
      success("Document saved", "Your edits have been saved to the database.");
    } catch (err) {
      error("Could not save document", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSavingType(null);
    }
  };

  const handleCopy = async (docType: DocumentType) => {
    const text = drafts[docType];
    if (!text) return;
    try {
      const ok = await copyToClipboard(text);
      if (ok) {
        setCopiedType(docType);
        success("Copied to clipboard", "Full document copied and ready to paste.");
        setTimeout(() => setCopiedType((c) => (c === docType ? null : c)), 2200);
      } else {
        error("Copy failed", "Your browser blocked clipboard access.");
      }
    } catch {
      error("Copy failed", "Unable to access the clipboard.");
    }
  };

  const handleDownloadMd = (docType: DocumentType) => {
    if (!project) return;
    const suffix = docType === "ba_doc" ? "ba-documentation" : "ai-dev-prompt";
    downloadTextFile(
      drafts[docType],
      `${slugify(project.name)}-${suffix}.md`,
      "text/markdown;charset=utf-8"
    );
    success("Downloaded Markdown (.md)");
  };

  const handleDownloadTxt = (docType: DocumentType) => {
    if (!project) return;
    const suffix = docType === "ba_doc" ? "ba-documentation" : "ai-dev-prompt";
    downloadTextFile(
      markdownToPlainText(drafts[docType]),
      `${slugify(project.name)}-${suffix}.txt`,
      "text/plain;charset=utf-8"
    );
    success("Downloaded Plain Text (.txt)");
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
      {!project.spec_approved ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Approve your specification first"
          description="Both BA Documentation and AI Development Prompts are generated directly from your approved specification so nothing is invented or missed."
          action={
            <Link to={`/projects/${id}/specification`}>
              <Button>
                Go to Specification Review
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {/* Tabs Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-subtle dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setActiveTab("ba_doc")}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all",
                  activeTab === "ba_doc"
                    ? "bg-brand-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                )}
              >
                <FileText className="h-4 w-4" />
                Business Analysis Documentation
                {documents.ba_doc && (
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      activeTab === "ba_doc" ? "bg-sky-200" : "bg-emerald-500"
                    )}
                  />
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("dev_prompt")}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all",
                  activeTab === "dev_prompt"
                    ? "bg-brand-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                )}
              >
                <Code2 className="h-4 w-4" />
                AI Development Prompt
                {documents.dev_prompt && (
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      activeTab === "dev_prompt" ? "bg-sky-200" : "bg-emerald-500"
                    )}
                  />
                )}
              </button>
            </div>

            {activeDoc && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <AIModeBadge mode={activeDoc.mode} compact />
                <span>Updated {formatRelativeDate(activeDoc.updated_at)}</span>
              </div>
            )}
          </div>

          {/* Optional Preferred Tech Stack control for AI Development Prompt */}
          {activeTab === "dev_prompt" && (
            <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Label htmlFor="stack-override" className="text-xs text-slate-600 dark:text-slate-400">
                  Target development stack for this prompt (optional)
                </Label>
                <Input
                  id="stack-override"
                  value={stackOverride}
                  onChange={(e) => setStackOverride(e.target.value)}
                  placeholder="e.g., React + TypeScript + FastAPI + SQLite (or Next.js + Supabase)"
                  className="mt-1.5"
                />
              </div>
              <Button
                variant={activeDoc ? "secondary" : "default"}
                onClick={() => handleGenerate("dev_prompt")}
                disabled={generatingType !== null}
              >
                {generatingType === "dev_prompt" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : activeDoc ? (
                  <RefreshCw className="h-4 w-4" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {activeDoc ? "Regenerate Prompt" : "Generate Prompt"}
              </Button>
            </Card>
          )}

          {/* Document Content Area */}
          {!activeDoc ? (
            generatingType === activeTab ? (
              <Card className="flex min-h-[360px] flex-col items-center justify-center gap-3 p-10 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {activeTab === "ba_doc"
                    ? "Drafting formal BA Documentation..."
                    : "Engineering your AI Development Prompt..."}
                </h2>
                <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">
                  Using your approved project specification as the single source of truth.
                </p>
              </Card>
            ) : (
              <EmptyState
                icon={activeTab === "ba_doc" ? FileText : FileCode2}
                title={
                  activeTab === "ba_doc"
                    ? "Generate Business Analysis Documentation"
                    : "Generate AI Development Prompt"
                }
                description={
                  activeTab === "ba_doc"
                    ? "Produces an executive summary, business & functional requirements, stakeholder analysis, user stories, Given/When/Then acceptance criteria, use cases, and scope."
                    : "Produces a comprehensive, implementation-ready master prompt tailored for Claude, ChatGPT, Cursor, or Antigravity."
                }
                action={
                  <Button onClick={() => handleGenerate(activeTab)}>
                    <Sparkles className="h-4 w-4" />
                    {activeTab === "ba_doc"
                      ? "Generate BA Documentation"
                      : "Generate AI Development Prompt"}
                  </Button>
                }
              />
            )
          ) : (
            <div className="space-y-4">
              {activeDoc.is_demo && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200/90 bg-amber-50/90 px-4 py-3 text-sm text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                  <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    <strong>DEMO MODE:</strong> Generated locally from your approved specification.
                    Add <code className="rounded bg-amber-100 px-1 py-0.5 text-xs dark:bg-amber-900/60">GEMINI_API_KEY</code> in{" "}
                    <code className="rounded bg-amber-100 px-1 py-0.5 text-xs dark:bg-amber-900/60">backend/.env</code>{" "}
                    and regenerate for live Gemini AI output.
                  </span>
                </div>
              )}

              {/* Action Bar */}
              <Card className="flex flex-wrap items-center justify-between gap-2.5 p-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    variant={viewMode[activeTab] === "preview" ? "soft" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode((p) => ({ ...p, [activeTab]: "preview" }))}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </Button>
                  <Button
                    variant={viewMode[activeTab] === "edit" ? "soft" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode((p) => ({ ...p, [activeTab]: "edit" }))}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  {isDirty && <Badge variant="amber">Unsaved edits</Badge>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isDirty && (
                    <Button
                      size="sm"
                      onClick={() => handleSave(activeTab)}
                      disabled={savingType === activeTab}
                    >
                      {savingType === activeTab ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      Save
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy(activeTab)}
                  >
                    {copiedType === activeTab ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDownloadMd(activeTab)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    .md
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDownloadTxt(activeTab)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    .txt
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleGenerate(activeTab)}
                    disabled={generatingType !== null}
                    title="Regenerate using approved specification"
                  >
                    <RefreshCw
                      className={cn(
                        "h-3.5 w-3.5",
                        generatingType === activeTab && "animate-spin"
                      )}
                    />
                    Regenerate
                  </Button>
                </div>
              </Card>

              {/* Preview / Edit Panel */}
              <Card className="overflow-hidden">
                {viewMode[activeTab] === "preview" ? (
                  <div className="max-h-[72vh] overflow-y-auto p-6 sm:p-8">
                    <MarkdownView content={activeDraft} />
                  </div>
                ) : (
                  <div className="p-4">
                    <Textarea
                      value={activeDraft}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [activeTab]: e.target.value }))
                      }
                      className="min-h-[560px] w-full resize-y font-mono text-[13px] leading-6"
                      aria-label="Edit Markdown document"
                    />
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Markdown supported • {activeDraft.length.toLocaleString()} characters</span>
                      <div className="flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setViewMode((p) => ({ ...p, [activeTab]: "preview" }))}
                        >
                          Back to Preview
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSave(activeTab)}
                          disabled={!isDirty || savingType === activeTab}
                        >
                          <Save className="h-3.5 w-3.5" />
                          {savingType === activeTab ? "Saving..." : "Save Changes"}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      )}
    </ProjectLayout>
  );
}
