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
      className={cn("grid grid-cols-4 gap-1.5", className)}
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
              "flex min-h-[52px] flex-col items-center justify-center gap-px rounded-[14px] border transition-colors",
              active
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:bg-muted/60",
            )}
          >
            <span className="text-[13px] font-bold tracking-[0.04em]">
              {shortLabel(exam.name)}
            </span>
            <span className="text-[11px] font-medium tabular-nums opacity-80">
              {exam.questionIds.length}
            </span>
          </button>
        );
      })}
    </div>
  );
}
