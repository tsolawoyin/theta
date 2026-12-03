"use client";

import { Flag } from "lucide-react";

import { cn } from "@/lib/utils";

export default function QuestionMeta({
  examName,
  number,
  total,
  flagged,
  onToggleFlag,
}: {
  examName: string;
  number: number;
  total: number;
  flagged: boolean;
  onToggleFlag: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-[13px] text-muted-foreground">
        <span className="font-semibold text-foreground">{examName}</span>
        <span className="px-1.5" aria-hidden="true">
          ·
        </span>
        Question {number} of {total}
      </p>

      <button
        type="button"
        onClick={onToggleFlag}
        aria-pressed={flagged}
        aria-label={flagged ? "Remove flag from this question" : "Flag this question"}
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full transition-colors",
          flagged
            ? "text-destructive hover:bg-destructive/10"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        <Flag className={cn("size-5", flagged && "fill-current")} aria-hidden="true" />
      </button>
    </div>
  );
}
