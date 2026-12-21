import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Circle,
  FlaskConical,
  Loader2,
  Pencil,
  Send,
  User,
  X,
} from "lucide-react";
import { MarkdownView } from "@/components/MarkdownView";
import { AIModeBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { useToast } from "@/hooks/useToast";
import { ProjectLayout } from "@/layouts/ProjectLayout";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import type { AIMode, DiscoveryMessage, DiscoveryProgress, Project } from "@/types";

export function DiscoveryPage() {
  const { projectId } = useParams();
  const id = Number(projectId);
  const navigate = useNavigate();
  const { success, error, info } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [messages, setMessages] = useState<DiscoveryMessage[]>([]);
  const [progress, setProgress] = useState<DiscoveryProgress | null>(null);
  const [mode, setMode] = useState<AIMode>("demo");
  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const initializeDiscovery = async () => {
    setLoading(true);
    setInitError(null);
    try {
      const proj = await api.getProject(id);
      setProject(proj);
      const state = await api.startDiscovery(id);
      setMessages(state.messages);
      setProgress(state.progress);
      setMode(state.mode);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setInitError(message);
      error("Could not open discovery session", message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!id || Number.isNaN(id)) {
      navigate("/dashboard");
      return;
    }
    void initializeDiscovery();
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      const result = await api.sendMessage(id, content);
      setMessages((prev) => [...prev, result.user_message, result.assistant_message]);
      setProgress(result.progress);
      setMode(result.mode);
      setDraft("");
    } catch (err) {
      error("Could not send message", err instanceof Error ? err.message : "AI request failed");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const startEdit = (msg: DiscoveryMessage) => {
    setEditingId(msg.id);
    setEditText(msg.content);
  };

  const saveEdit = async (messageId: number) => {
    if (!editText.trim()) return;
    setSavingEdit(true);
    try {
      const updated = await api.editMessage(id, messageId, editText.trim());
      setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setEditingId(null);
      success("Answer updated", "Your edited response has been saved.");
    } catch (err) {
      error("Could not update answer", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleFinishDiscovery = async () => {
    setFinishing(true);
    try {
      await api.finishDiscovery(id);
      info("Generating specification...", "Moving to Specification Review.");
      navigate(`/projects/${id}/specification?autogenerate=1`);
    } catch (err) {
      error("Could not finish discovery", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setFinishing(false);
    }
  };

  if (loading || !project) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <p className="text-sm">Loading AI discovery workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <ProjectLayout project={project}>
      {initError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200/90 bg-red-50/90 px-4 py-3 text-sm text-red-900 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-200">
          <span>
            <span className="font-semibold">AI Discovery error:</span> {initError}
          </span>
          <Button variant="secondary" size="sm" onClick={() => void initializeDiscovery()}>
            Retry
          </Button>
        </div>
      )}
      {!initError && mode === "demo" && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200/90 bg-amber-50/90 px-4 py-3 text-sm text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="font-semibold">DEMO MODE active:</span> No{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 text-xs dark:bg-amber-900/60">
              GEMINI_API_KEY
            </code>{" "}
            is configured on the backend, so these interview questions are deterministic sample
            prompts. Everything saves normally and works end-to-end.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Conversation Panel */}
        <Card className="flex h-[calc(100vh-300px)] min-h-[520px] flex-col overflow-hidden lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Requirements Discovery Interview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Answer one question at a time. Hover any of your answers to edit it.
              </p>
            </div>
            <AIModeBadge mode={mode} compact />
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const isEditing = editingId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={cn(
                    "group flex gap-3",
                    isUser ? "flex-row-reverse" : "flex-row"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                      isUser
                        ? "bg-brand-600 text-white"
                        : "border border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-800 dark:bg-brand-950/70 dark:text-sky-300"
                    )}
                  >
                    {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </div>

                  <div
                    className={cn(
                      "relative max-w-[82%] rounded-2xl px-4 py-3 text-sm",
                      isUser
                        ? "bg-brand-600 text-white shadow-sm"
                        : "border border-slate-200/90 bg-slate-50/90 text-slate-800 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-100"
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span
                        className={cn(
                          "text-[11px] font-semibold uppercase tracking-wide",
                          isUser ? "text-blue-100" : "text-brand-600 dark:text-sky-400"
                        )}
                      >
                        {isUser ? "You" : "Promptly Analyst"}
                      </span>
                      {isUser && !isEditing && (
                        <button
                          type="button"
                          onClick={() => startEdit(msg)}
                          className="rounded p-0.5 text-blue-100 opacity-75 transition-opacity hover:bg-white/15 hover:opacity-100"
                          title="Edit this answer"
                          aria-label="Edit this answer"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="mt-2 space-y-2">
                        <Textarea
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="min-h-[100px] w-full resize-y border-white/30 bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                        />
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setEditingId(null)}
                            disabled={savingEdit}
                          >
                            <X className="h-3.5 w-3.5" />
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            className="bg-white text-brand-700 hover:bg-blue-50"
                            onClick={() => saveEdit(msg.id)}
                            disabled={savingEdit}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Save
                          </Button>
                        </div>
                      </div>
                    ) : isUser ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    ) : (
                      <MarkdownView
                        content={msg.content}
                        className="text-sm leading-relaxed [&_p:last-child]:mb-0"
                      />
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-800 dark:bg-brand-950/70 dark:text-sky-300">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
                  Thinking through your answer...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="border-t border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-end gap-2.5">
              <Textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your answer in plain English... (Enter to send, Shift+Enter for new line)"
                className="min-h-[54px] max-h-[140px] flex-1 resize-none"
                disabled={sending}
              />
              <Button type="submit" disabled={sending || !draft.trim()} className="h-[54px] px-5">
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Send
              </Button>
            </div>
          </form>
        </Card>

        {/* Progress Sidebar */}
        <div className="space-y-4 lg:col-span-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Discovery Progress
              </h3>
              <span className="text-sm font-bold text-brand-600 dark:text-sky-400">
                {progress?.percent ?? 0}%
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {progress?.covered_count ?? 0} of {progress?.total_count ?? 10} discovery areas
              covered
            </p>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-600 to-sky-400 transition-all duration-300"
                style={{ width: `${progress?.percent ?? 0}%` }}
              />
            </div>

            <ul className="mt-5 space-y-2">
              {progress?.areas.map((area) => (
                <li
                  key={area.id}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium",
                    area.covered
                      ? "bg-emerald-50/70 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                      : "text-slate-500 dark:text-slate-400"
                  )}
                >
                  {area.covered ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600" />
                  )}
                  <span>{area.label}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Button
                className="w-full"
                onClick={handleFinishDiscovery}
                disabled={finishing}
              >
                {finishing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
                {progress?.is_complete ? "Generate Specification" : "Finish Discovery Early"}
              </Button>
              <p className="mt-2 text-center text-[11px] text-slate-500 dark:text-slate-400">
                Missing areas will be clearly labeled as AI assumptions.
              </p>
            </div>
          </Card>

          <Card className="p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Project Brief
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {project.description}
            </p>
            {project.target_audience && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                <strong className="text-slate-700 dark:text-slate-200">Audience:</strong>{" "}
                {project.target_audience}
              </p>
            )}
            {project.preferred_stack && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                <strong className="text-slate-700 dark:text-slate-200">Stack:</strong>{" "}
                {project.preferred_stack}
              </p>
            )}
          </Card>
        </div>
      </div>
    </ProjectLayout>
  );
}
