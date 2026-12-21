import { RefreshCw, Moon, Sun, ShieldCheck, KeyRound, Server } from "lucide-react";
import { AIModeBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAIStatus } from "@/hooks/useAIStatus";
import { useTheme } from "@/hooks/useTheme";

export function SettingsPage() {
  const { status, loading, refresh } = useAIStatus();
  const { theme, setTheme } = useTheme();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          View AI engine status, configure appearance, and check backend security settings.
        </p>
      </div>

      {/* AI Provider Status */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/70 dark:text-sky-400">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                AI Engine Status
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {status?.message || "Checking backend connection..."}
              </p>
              {status && (
                <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                  <AIModeBadge mode={status.mode} />
                  <span>Model: <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">{status.model}</code></span>
                </div>
              )}
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <KeyRound className="h-3.5 w-3.5 text-brand-600 dark:text-sky-400" />
            Enabling Live Google Gemini AI
          </div>
          <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            <li>
              Copy <code className="rounded bg-white px-1 py-0.5 dark:bg-slate-800">backend/.env.example</code> to{" "}
              <code className="rounded bg-white px-1 py-0.5 dark:bg-slate-800">backend/.env</code>.
            </li>
            <li>
              Set <code className="rounded bg-white px-1 py-0.5 dark:bg-slate-800">GEMINI_API_KEY=your_api_key</code>{" "}
              (never placed in frontend files).
            </li>
            <li>
              Restart the FastAPI backend server and click <strong>Refresh</strong> above.
            </li>
          </ol>
        </div>
      </Card>

      {/* Appearance */}
      <Card className="p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Appearance
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Choose your preferred interface theme. Your choice is saved locally in your browser.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
              theme === "light"
                ? "border-brand-500 bg-brand-50/60 ring-1 ring-brand-500/30 dark:bg-brand-950/30"
                : "border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Sun className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Light</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Clean, bright SaaS workspace</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
              theme === "dark"
                ? "border-brand-500 bg-brand-50/60 ring-1 ring-brand-500/30 dark:bg-brand-950/40"
                : "border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-sky-400">
              <Moon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Dark</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Low-glare focused workspace</p>
            </div>
          </button>
        </div>
      </Card>

      {/* Security note */}
      <Card className="flex items-start gap-3 p-5">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <div className="text-sm text-slate-600 dark:text-slate-400">
          <p className="font-semibold text-slate-900 dark:text-slate-100">Security &amp; Privacy</p>
          <p className="mt-1 leading-relaxed">
            Promptly stores all projects, discovery conversations, specifications, and documents
            persistently in your configured database (SQLite locally, PostgreSQL in production).
            API keys are read exclusively by the Python backend and are never returned to or bundled
            into the frontend.
          </p>
        </div>
      </Card>
    </div>
  );
}
