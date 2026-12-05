"use client";

import { cn } from "@/lib/utils";
import Exam, { ExamId } from "@/session/schema/exam";

function shortLabel(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "EXM";
  return trimmed.slice(0, 3).toUpperCase();
}

export default function ExamTabs({
  exams,
  activeId,
  onSelect,
  className,
}: {
  exams: Exam[];
  activeId: ExamId;
  onSelect: (examId: ExamId) => void;
  className?: string;
}) {
  if (exams.length <= 1) return null;

  return (
    <div
      role="tablist"
      aria-label="Exams"
      className={cn(
        "scrollbar-none flex gap-1 overflow-x-auto rounded-2xl bg-muted/40 p-1",
        className,
      )}
    >
      {exams.map((exam) => {
        const active = exam.id === activeId;

        return (
          <button
            key={exam.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(exam.id)}
            className={cn(
              "flex min-h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
              active
                ? "bg-card text-foreground shadow-sm ring-1 ring-border/60"
                : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
            )}
          >
            <span className="truncate tracking-[0.02em]">
              {shortLabel(exam.name)}
            </span>
            <span
              className={cn(
                "shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums",
                active
                  ? "bg-primary/10 text-primary"
                  : "bg-background/70 text-muted-foreground",
              )}
            >
              {exam.questionIds.length}
            </span>
          </button>
        );
      })}
    </div>
  );
}
