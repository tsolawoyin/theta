"use client";

import type { QuestionId } from "@/bank/schema/constant";
import { cn } from "@/lib/utils";
import type Exam, { ExamId } from "@/session/schema/exam";

function shortLabel(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.slice(0, 3).toUpperCase() : "—";
}

export default function ExamTabs({
  exams,
  activeId,
  answeredIds,
  onSelect,
  className,
}: {
  exams: Exam[];
  activeId: ExamId;
  answeredIds: Set<QuestionId>;
  onSelect: (examId: ExamId) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label="Exams"
      className={cn("grid grid-cols-4 gap-1.5", className)}
    >
      {exams.map((exam) => {
        const active = exam.id === activeId;
        const answered = exam.questions.filter((id) => answeredIds.has(id)).length;

        return (
          <button
            key={exam.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(exam.id)}
            className={cn(
              "flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl border px-1 text-[13px] font-bold tracking-wide transition-colors",
              active
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-muted/40 text-muted-foreground hover:bg-muted",
            )}
          >
            <span>{shortLabel(exam.name)}</span>
            <span className="text-[11px] font-medium tabular-nums">
              {answered}/{exam.questions.length}
            </span>
          </button>
        );
      })}
    </div>
  );
}
