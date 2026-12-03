import { Button } from "@/components/ui/button";
import type { QuestionFormFooterProps } from "@/bank/question-types/form-registry";

/**
 * One obvious primary action, with batch-adding kept as a quiet secondary.
 * Shared by every manual question form so the footer never drifts.
 */
export default function QuestionFormFooter({
  editing,
  onDone,
  primaryLabel,
  secondaryLabel,
  showSecondary = true,
}: {
  editing: boolean;
  onDone: (close: boolean) => void;
} & QuestionFormFooterProps) {
  return (
    <footer className="flex shrink-0 flex-col gap-1.5 border-t border-border bg-background px-4 py-3 sm:px-5 md:px-6 lg:px-8 xl:px-10">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-1.5">
        <Button
          type="button"
          className="h-11 w-full rounded-xl bg-primary text-[14px] font-semibold text-primary-foreground hover:bg-primary/90"
          onClick={() => onDone(true)}
        >
          {primaryLabel ?? (editing ? "Update question" : "Add question")}
        </Button>
        {showSecondary ? (
          <button
            type="button"
            onClick={() => onDone(false)}
            className="min-h-9 rounded-lg px-3 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {secondaryLabel ?? (editing ? "Update and add another" : "Add another")}
          </button>
        ) : null}
      </div>
    </footer>
  );
}
