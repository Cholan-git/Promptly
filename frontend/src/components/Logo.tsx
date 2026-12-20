import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showTagline?: boolean;
  compact?: boolean;
}

export function Logo({ className, showTagline = false, compact = false }: LogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 via-brand-600 to-sky-400 text-white shadow-sm shadow-brand-600/25">
        <Sparkles className="h-4 w-4" strokeWidth={2.2} />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Promptly
          </span>
          {showTagline && (
            <span className="mt-0.5 text-[10px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
              Think it. Structure it. Build it.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
