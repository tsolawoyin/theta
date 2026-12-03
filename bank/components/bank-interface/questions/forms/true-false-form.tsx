"use client";

import { useState } from "react";
import { toast } from "sonner";

import FieldLabel from "@/components/design/field-label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useBank } from "@/bank/provider/bank-provider";
import type { QuestionFormProps } from "@/bank/question-types/form-registry";
import { TrueFalse } from "@/bank/schema/question";
import { cn } from "@/lib/utils";
import QuestionFormFooter from "../question-form-footer";
import QuestionCommonFields from "../common-fields";

type FormState = {
  question: string;
  explanation: string;
  isTrue: boolean | null;
};

const ANSWERS = [
  { value: true, label: "True" },
  { value: false, label: "False" },
];

export default function TrueFalseForm({ onDone, question, onSave, footer }: QuestionFormProps) {
  const { bank, setBank, currentFolder, currentEditingQuestion } = useBank();

  const target = question ?? currentEditingQuestion;
  const editing = target instanceof TrueFalse ? target : null;

  const [formKey, setFormKey] = useState(0);
  const [form, setForm] = useState<FormState>(() => ({
    question: target?.body ?? "",
    explanation: target?.explanation ?? "",
    isTrue: editing?.isTrue ?? null,
  }));

  const validate = () => {
    if (!form.question.trim()) {
      toast.error("Add the statement to continue", { position: "top-right" });
      return false;
    }
    if (form.isTrue === null) {
      toast.error("Choose whether the statement is true or false", {
        position: "top-right",
      });
      return false;
    }
    return true;
  };

  const resetLocal = () => {
    setForm({ question: "", explanation: "", isTrue: null });
    setFormKey((key) => key + 1);
  };

  const createOrUpdateQuestion = (close: boolean) => {
    if ((!bank && !onSave) || !validate() || form.isTrue === null) return;

    const details = {
      body: form.question,
      isTrue: form.isTrue,
      explanation: form.explanation || undefined,
    };

    if (editing) {
      const next = editing.patch(details);
      if (onSave) onSave(next);
      else if (bank) setBank(bank.patchNode({ nodeId: editing.id, patch: next }));
    } else {
      const next = new TrueFalse({
        bankId: bank?.id ?? "",
        parentId: currentFolder?.id,
        body: details.body,
        isTrue: details.isTrue,
        explanation: details.explanation,
      });
      if (onSave) onSave(next);
      else if (bank) {
        setBank(
          bank.addNode({
            node: next,
            parentId: currentFolder?.id ?? null,
          }),
        );
      }
    }

    toast.success(`Question ${editing ? "updated" : "added"} successfully`, {
      position: "top-right",
    });

    if (!close) resetLocal();
    onDone(close);
  };

  return (
    <>
      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 md:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-[18px]">
          <QuestionCommonFields
            question={form.question}
            explanation={form.explanation}
            onQuestionChange={(content) => setForm((prev) => ({ ...prev, question: content }))}
            onExplanationChange={(content) =>
              setForm((prev) => ({ ...prev, explanation: content }))
            }
            formKey={formKey}
            autoFocusStem={!editing}
          />

          <div>
            <FieldLabel hint="Choose the correct judgment">Answer</FieldLabel>
            <RadioGroup
              value={form.isTrue === null ? "" : String(form.isTrue)}
              onValueChange={(value) => setForm((prev) => ({ ...prev, isTrue: value === "true" }))}
              className="grid grid-cols-2 gap-2"
            >
              {ANSWERS.map((answer) => {
                const id = `true-false-${answer.label.toLowerCase()}`;
                const active = form.isTrue === answer.value;
                return (
                  <label
                    key={id}
                    htmlFor={id}
                    className={cn(
                      "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 text-[14px] font-semibold transition-colors",
                      active
                        ? "border-correct-border bg-correct text-correct-foreground"
                        : "text-foreground hover:bg-muted",
                    )}
                  >
                    <RadioGroupItem
                      id={id}
                      value={String(answer.value)}
                      aria-label={`Answer ${answer.label}`}
                      className="size-[22px] border-border data-checked:border-correct-border data-checked:bg-correct-border"
                    />
                    {answer.label}
                  </label>
                );
              })}
            </RadioGroup>
          </div>
        </div>
      </div>

      <QuestionFormFooter
        editing={Boolean(editing)}
        onDone={createOrUpdateQuestion}
        {...footer}
      />
    </>
  );
}
