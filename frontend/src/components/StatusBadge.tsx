import { CheckCircle2, Clock, FileText, FlaskConical, MessageSquareText, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/card";
import type { AIMode, ProjectStatus } from "@/types";

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  switch (status) {
    case "completed":
      return (
        <Badge variant="emerald">
          <CheckCircle2 className="h-3 w-3" />
          Completed
        </Badge>
      );
    case "approved":
      return (
        <Badge variant="blue">
          <FileText className="h-3 w-3" />
          Spec Approved
        </Badge>
      );
    case "specification":
      return (
        <Badge variant="purple">
          <Clock className="h-3 w-3" />
          In Review
        </Badge>
      );
    case "discovery":
    default:
      return (
        <Badge variant="sky">
          <MessageSquareText className="h-3 w-3" />
          Discovery
        </Badge>
      );
  }
}

export function AIModeBadge({ mode, compact = false }: { mode: AIMode; compact?: boolean }) {
  if (mode === "live") {
    return (
      <Badge variant="emerald">
        <Sparkles className="h-3 w-3" />
        {compact ? "Gemini AI" : "Live Gemini AI"}
      </Badge>
    );
  }
  return (
    <Badge variant="amber">
      <FlaskConical className="h-3 w-3" />
      {compact ? "Demo Mode" : "DEMO MODE"}
    </Badge>
  );
}
