import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Lightbulb, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useToast } from "@/hooks/useToast";
import { api } from "@/services/api";

const EXAMPLES = [
  {
    name: "StudySprint",
    description:
      "A web app that helps college students break exam syllabuses into calm daily study goals with short focus timers and progress streaks.",
    problem_statement:
      "Students feel overwhelmed by huge exam syllabuses and don't know what to study each day.",
    target_audience: "University and high school students preparing for exams.",
    preferred_stack: "React, TypeScript, FastAPI, SQLite",
  },
  {
    name: "Local Pantry",
    description:
      "A simple platform where neighborhood grocery stores post soon-to-expire produce bundles at discounts so locals can reserve and pick them up.",
    problem_statement:
      "Small grocery shops waste fresh food every evening while families look for affordable groceries.",
    target_audience: "Independent store owners and budget-conscious local shoppers.",
    preferred_stack: "",
  },
];

export function CreateProjectPage() {
  const navigate = useNavigate();
  const { success, error } = useToast();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [problemStatement, setProblemStatement] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [preferredStack, setPreferredStack] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const applyExample = (ex: (typeof EXAMPLES)[number]) => {
    setName(ex.name);
    setDescription(ex.description);
    setProblemStatement(ex.problem_statement);
    setTargetAudience(ex.target_audience);
    setPreferredStack(ex.preferred_stack);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      error("Project name needed", "Please enter at least 2 characters for your project name.");
      return;
    }
    if (description.trim().length < 10) {
      error(
        "Tell us a bit more",
        "Please describe your idea in at least 10 characters using plain English."
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createProject({
        name: name.trim(),
        description: description.trim(),
        problem_statement: problemStatement.trim(),
        target_audience: targetAudience.trim(),
        preferred_stack: preferredStack.trim(),
      });
      success("Project created!", "Starting your AI discovery workspace...");
      navigate(`/projects/${created.id}/discovery`);
    } catch (err) {
      error("Could not create project", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Create a New Project
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Describe your idea in plain English — no technical jargon required. We'll guide you
          through the details in the AI Discovery Workspace.
        </p>
      </div>

      {/* Quick examples for beginners */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-brand-200/70 bg-brand-50/50 px-4 py-3 text-xs dark:border-brand-900/60 dark:bg-brand-950/30">
        <span className="inline-flex items-center gap-1.5 font-medium text-brand-700 dark:text-sky-300">
          <Lightbulb className="h-3.5 w-3.5" />
          Need inspiration? Try an example:
        </span>
        {EXAMPLES.map((ex) => (
          <button
            key={ex.name}
            type="button"
            onClick={() => applyExample(ex)}
            className="rounded-md border border-brand-200 bg-white px-2.5 py-1 font-medium text-brand-700 transition-colors hover:bg-brand-100 dark:border-brand-800 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-brand-900/50"
          >
            {ex.name}
          </button>
        ))}
      </div>

      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="project-name">
              Project name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="project-name"
              placeholder="e.g., StudySprint, InvoiceBuddy, Local Pantry"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5"
              required
              minLength={2}
              maxLength={200}
            />
          </div>

          <div>
            <Label htmlFor="project-desc">
              Idea description <span className="text-red-500">*</span>
            </Label>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Explain what you want to build as if telling a friend. What should it do?
            </p>
            <Textarea
              id="project-desc"
              placeholder="I want to build an app that helps..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-2 min-h-[120px]"
              required
              minLength={10}
            />
          </div>

          <div>
            <Label htmlFor="project-problem">Problem being solved</Label>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              What frustration, bottleneck, or gap does this solve for people today?
            </p>
            <Textarea
              id="project-problem"
              placeholder="Currently, people struggle with..."
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              className="mt-2 min-h-[90px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="project-audience">Target audience</Label>
              <Input
                id="project-audience"
                placeholder="e.g., Freelancers, students, small clinics"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="mt-1.5"
              />
            </div>

            <div>
              <Label htmlFor="project-stack">
                Preferred technology stack{" "}
                <span className="font-normal text-slate-400">(optional)</span>
              </Label>
              <Input
                id="project-stack"
                placeholder="e.g., React, FastAPI, SQLite — or leave blank"
                value={preferredStack}
                onChange={(e) => setPreferredStack(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-brand-500" />
              Next step: Guided AI Discovery Interview
            </p>
            <div className="flex gap-2.5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate("/dashboard")}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create & Start Discovery"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}
