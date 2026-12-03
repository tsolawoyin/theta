"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";

import FieldLabel from "@/components/design/field-label";
import InputBox from "@/editor/advanced-input";
import ExplanationToolbar from "./explanation-toolbar";
import MinimalToolbar from "./bank-editor-toolbars";

/**
 * Stem + explanation fields shared by every question form. Each form keeps its
 * own text state and remounts these rich-text inputs via `formKey` on reset.
 */
export default function QuestionCommonFields({
  question,
  explanation,
  onQuestionChange,
  onExplanationChange,
  formKey,
  autoFocusStem = false,
}: {
  question: string;
  explanation: string;
  onQuestionChange: (content: string) => void;
  onExplanationChange: (content: string) => void;
  formKey: number;
  autoFocusStem?: boolean;
}) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [explanationEditor, setExplanationEditor] = useState<Editor | null>(null);

  return (
    <>
      <div>
        <FieldLabel>Question</FieldLabel>
        <div className="overflow-hidden rounded-xl border border-border bg-card transition-colors focus-within:border-foreground/60">
          <MinimalToolbar editor={editor} className="border-b border-border px-2 py-1.5" />
          <InputBox
            key={`stem-${formKey}`}
            defaultContent={question || null}
            minHeight={84}
            maxHeight={220}
            placeholder="Type the question stem"
            updater={onQuestionChange}
            autoFocus={autoFocusStem}
            showToolbar={false}
            setEditor={setEditor}
            className="min-h-[84px] px-4 py-3 text-[15px] leading-[1.5]"
          />
        </div>
      </div>

      <div>
        <FieldLabel hint="Optional">Explanation</FieldLabel>
        <div className="overflow-hidden rounded-xl border border-border bg-card transition-colors focus-within:border-foreground/60">
          <ExplanationToolbar editor={explanationEditor} className="border-b border-border px-2 py-1.5" />
          <InputBox
            key={`explanation-${formKey}`}
            defaultContent={explanation || null}
            minHeight={64}
            maxHeight={200}
            placeholder="Why is this the answer?"
            updater={onExplanationChange}
            showToolbar={false}
            setEditor={setExplanationEditor}
            className="min-h-[84px] px-4 py-3 text-[15px] leading-[1.5]"
          />
        </div>
      </div>

      <p className="font-mono text-[12px] text-muted-foreground">All text fields support LaTeX.</p>
    </>
  );
}
