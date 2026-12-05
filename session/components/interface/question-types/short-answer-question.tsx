"use client";

import { htmlToText } from "@/bank/helpers/exports";
import { ShortAnswer } from "@/bank/schema/question";
import InputBox from "@/editor/advanced-input";
import { cn } from "@/lib/utils";
import type { ShortAnswerAttempt } from "@/session/schema/attempt";

type ShortAnswerFeedback = {
  show: boolean;
  correct: boolean;
};

export default function ShortAnswerQuestion({
  question,
  attempt,
  locked = false,
  feedback,
  onChange,
}: {
  question: ShortAnswer;
  attempt?: ShortAnswerAttempt;
  locked?: boolean;
  feedback?: ShortAnswerFeedback;
  onChange: (text: string) => void;
}) {
  const showFeedback = feedback?.show ?? false;
  const currentText = attempt?.text ?? "";
  const currentPlain = htmlToText(currentText).trim();

  return (
    <div className="mt-5">
      <InputBox
        defaultContent={currentText || null}
        minHeight={30}
        showToolbar={false}
        editable={!locked}
        ariaLabel={`Your answer for ${question.id}`}
        placeholder="Type your answer"
        updater={(html) => {
          if (locked) return;
          // Ignore the editor's initial sync (and formatting-only no-ops) so
          // merely opening a question isn't recorded as an interaction.
          if (htmlToText(html).trim() === currentPlain) return;
          onChange(html);
        }}
        className={cn(
          "min-h-15 rounded-[18px] border border-border bg-card px-4 py-3 text-lg font-medium transition-colors",
          !locked && !showFeedback && "focus-within:border-foreground/60",
          showFeedback && feedback?.correct && "border-success/50 bg-success/5",
          showFeedback &&
            !feedback?.correct &&
            "border-destructive/50 bg-destructive/5",
        )}
      />
    </div>
  );
}
