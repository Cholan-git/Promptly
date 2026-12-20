import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  FileText,
  Layers,
  MessageSquareText,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/useTheme";

const FEATURES = [
  {
    icon: MessageSquareText,
    title: "Guided AI Discovery",
    description:
      "An intelligent business analyst interviews you one focused question at a time — uncovering hidden requirements without technical jargon.",
  },
  {
    icon: ClipboardCheck,
    title: "Structured Specifications",
    description:
      "Transforms your answers into a 16-section specification that clearly separates confirmed requirements from AI-generated assumptions.",
  },
  {
    icon: FileText,
    title: "Formal BA Documentation",
    description:
      "Generates executive-ready business analysis docs with stakeholder analysis, user stories, Given/When/Then criteria, and use cases.",
  },
  {
    icon: Code2,
    title: "AI Development Prompts",
    description:
      "Produces detailed, implementation-ready build prompts tailored to your tech stack for Claude, ChatGPT, Cursor, or Antigravity.",
  },
  {
    icon: Layers,
    title: "Editable Workspace",
    description:
      "Edit requirements, refine documents inline, persist everything in SQLite, copy in one click, or export as Markdown and TXT.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by Design",
    description:
      "Your Gemini API key stays strictly on the backend in environment variables. Works seamlessly in transparent Demo Mode without a key.",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Describe your idea",
    description:
      "Write your concept in plain English and answer focused follow-up questions in a calm, guided discovery session.",
  },
  {
    number: "02",
    title: "Review the specification",
    description:
      "Inspect all 16 requirement sections, verify confirmed items vs AI assumptions, make edits, and approve the blueprint.",
  },
  {
    number: "03",
    title: "Generate & build",
    description:
      "Instantly produce formal BA documentation and a comprehensive AI development prompt ready to copy, export, and ship.",
  },
];

const BENEFITS = [
  "Built for beginners, founders, students, BAs, and engineers",
  "Prevents vague prompts and costly rework during AI coding",
  "Never invents confirmed requirements — assumptions are always flagged",
  "Full Markdown preview, live editing, clipboard copy, and file export",
];

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
            <a href="#features" className="transition-colors hover:text-brand-600 dark:hover:text-sky-400">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-brand-600 dark:hover:text-sky-400">
              How it works
            </a>
            <a href="#benefits" className="transition-colors hover:text-brand-600 dark:hover:text-sky-400">
              Benefits
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/dashboard">
              <Button variant="ghost" size="sm">
                Dashboard
              </Button>
            </Link>
            <Link to="/projects/new">
              <Button size="sm">
                Start with an idea
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-slate-950">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.12),_rgba(56,189,248,0.06)_40%,_transparent_70%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.22),_rgba(56,189,248,0.08)_40%,_transparent_70%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-200/80 bg-brand-50/80 px-3.5 py-1 text-xs font-medium text-brand-700 dark:border-brand-800/80 dark:bg-brand-950/70 dark:text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              Think it. Structure it. Build it.
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-[54px] lg:leading-[1.1] dark:text-white">
              Your ideas deserve better documentation.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-300">
              Turn scattered thoughts into structured business requirements and powerful AI
              development prompts.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/projects/new">
                <Button size="lg" className="w-full sm:w-auto">
                  Start with an idea
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  Explore how it works
                </Button>
              </a>
            </div>
          </div>

          {/* Product Preview Card */}
          <div className="mx-auto mt-14 max-w-5xl rounded-2xl border border-slate-200/90 bg-slate-50/90 p-2 shadow-card dark:border-slate-800 dark:bg-slate-900/60">
            <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/80 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                </div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Promptly Workspace — Requirements Pipeline
                </span>
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700 dark:bg-brand-950 dark:text-sky-300">
                  MVP Ready
                </span>
              </div>
              <div className="grid grid-cols-1 divide-y divide-slate-200/80 md:grid-cols-3 md:divide-x md:divide-y-0 dark:divide-slate-800">
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-sky-400">
                    <MessageSquareText className="h-3.5 w-3.5" />
                    Discovery Interview
                  </div>
                  <p className="mt-3 rounded-lg bg-slate-100 p-3 text-xs leading-relaxed text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    "Who will be the primary users on day one, and what is the biggest frustration
                    they face right now?"
                  </p>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-brand-600 to-sky-400" />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    7 of 10 discovery areas covered
                  </p>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-sky-400">
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    16-Section Spec
                  </div>
                  <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <li className="flex items-center justify-between rounded-md border border-emerald-200/70 bg-emerald-50/50 px-2.5 py-1.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                      <span>Functional Requirements</span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">Confirmed</span>
                    </li>
                    <li className="flex items-center justify-between rounded-md border border-amber-200/70 bg-amber-50/50 px-2.5 py-1.5 dark:border-amber-900/50 dark:bg-amber-950/30">
                      <span>Non-Functional Targets</span>
                      <span className="font-semibold text-amber-700 dark:text-amber-300">Assumption</span>
                    </li>
                    <li className="flex items-center justify-between rounded-md border border-brand-200/70 bg-brand-50/50 px-2.5 py-1.5 dark:border-brand-900/50 dark:bg-brand-950/30">
                      <span>Given / When / Then</span>
                      <span className="font-semibold text-brand-700 dark:text-sky-300">Testable</span>
                    </li>
                  </ul>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-sky-400">
                    <Zap className="h-3.5 w-3.5" />
                    Dual Output
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="rounded-lg border border-slate-200/80 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/60">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        BA Documentation
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        Stakeholders, stories, use cases &amp; scope
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200/80 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/60">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        AI Development Prompt
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        Ready for Claude, ChatGPT, Cursor &amp; Antigravity
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Everything you need from raw idea to build prompt
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Promptly brings structure, clarity, and rigor to early product planning — without the
            complexity of enterprise tools.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-subtle transition-all hover:border-brand-300 hover:shadow-card dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-brand-700"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white dark:bg-brand-950/70 dark:text-sky-400">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-slate-200/80 bg-white py-20 dark:border-slate-800/80 dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Three steps to implementation-ready specs
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              A calm, repeatable workflow designed for both non-technical creators and seasoned
              developers.
            </p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.number}
                className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white shadow-sm">
                  {step.number}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section id="benefits" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-slate-200/90 bg-white p-8 shadow-subtle md:grid-cols-2 md:p-12 dark:border-slate-800 dark:bg-slate-900/90">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Bridge the gap between human intent and AI execution.
            </h2>
            <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-400">
              AI coding tools are only as good as the specifications they receive. Promptly acts as
              your structured thinking partner so every project starts with clear scope, verified
              requirements, and zero ambiguity.
            </p>
          </div>
          <ul className="space-y-3.5">
            {BENEFITS.map((benefit) => (
              <li
                key={benefit}
                className="flex items-start gap-3 rounded-xl border border-slate-200/70 bg-slate-50/80 p-3.5 text-sm font-medium text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-sky-400" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-sky-500 px-6 py-14 text-center text-white shadow-lg sm:px-12">
          <h2 className="text-3xl font-bold tracking-tight">Ready to structure your next idea?</h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-blue-100">
            Open your Promptly workspace and go from a rough sentence to formal BA documentation and
            a complete build prompt in minutes.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/projects/new">
              <Button
                size="lg"
                className="bg-white text-brand-700 hover:bg-blue-50 dark:bg-white dark:text-brand-700 dark:hover:bg-blue-50"
              >
                Start with an idea
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/dashboard">
              <Button
                variant="ghost"
                size="lg"
                className="border border-white/30 text-white hover:bg-white/10 hover:text-white dark:text-white"
              >
                Open Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <Logo showTagline />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Promptly — AI-powered requirements engineering &amp; prompt generation workspace.
          </p>
        </div>
      </footer>
    </div>
  );
}
