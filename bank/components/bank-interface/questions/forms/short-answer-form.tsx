"use client";

import { useState } from "react";
import { v4 } from "uuid";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

import FieldLabel from "@/components/design/field-label";
import InputBox from "@/editor/advanced-input";
import { htmlToText } from "@/bank/helpers/exports";
import { useBank } from "@/bank/provider/bank-provider";
import type { QuestionFormProps } from "@/bank/question-types/form-registry";
import { ShortAnswer } from "@/bank/schema/question";
import { cn } from "@/lib/utils";
import QuestionFormFooter from "../question-form-footer";
import QuestionCommonFields from "../common-fields";

type AnswerState = { id: string; value: string };

type FormState = {
  answers: AnswerState[];
  question: string;
  explanation: string;
};

const MAX_ANSWERS = 8;

export default function ShortAnswerForm({ onDone, question, onSave, footer }: QuestionFormProps) {
  const { bank, setBank, currentFolder, currentEditingQuestion } = useBank();

  const target = question ?? currentEditingQuestion;
  const editing = target instanceof ShortAnswer ? target : null;

  const [formKey, setFormKey] = useState(0);
  const [form, setForm] = useState<FormState>(() => {
    const values = editing?.acceptableAnswers.length ? editing.acceptableAnswers : [""];
    return {
      answers: values.map((value) => ({ id: v4(), value })),
      question: target?.body ?? "",
      explanation: target?.explanation ?? "",
    };
  });

  const validate = () => {
    if (!form.question.trim()) {
      toast.error("Add the question to continue", { position: "top-right" });
      return false;
    }
    const filled = form.answers.filter((answer) => htmlToText(answer.value).trim());
    if (filled.length === 0) {
      toast.error("Add at least one acceptable answer", { position: "top-right" });
      return false;
    }
    return true;
  };

  const resetLocal = () => {
    setForm({
      answers: [{ id: v4(), value: "" }],
      question: "",
      explanation: "",
    });
    setFormKey((key) => key + 1);
  };

  const createOrUpdateQuestion = (close: boolean) => {
    if ((!bank && !onSave) || !validate()) return;

    const acceptableAnswers = form.answers
      .map((answer) => answer.value)
      .filter((value) => htmlToText(value).trim());
    if (acceptableAnswers.length === 0) return;

    const details = {
      body: form.question,
      acceptableAnswers,
      explanation: form.explanation || undefined,
    };

    if (editing) {
      const next = editing.patch(details);
      if (onSave) onSave(next);
      else if (bank) setBank(bank.patchNode({ nodeId: editing.id, patch: next }));
    } else {
      const next = new ShortAnswer({
        bankId: bank?.id ?? "",
        parentId: currentFolder?.id,
        body: details.body,
        acceptableAnswers: details.acceptableAnswers,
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

  const addAnswer = () => {
    if (form.answers.length >= MAX_ANSWERS) {
      toast.error(`You can add up to ${MAX_ANSWERS} acceptable answers`, {
        position: "top-right",
      });
      return;
    }
    setForm((prev) => ({
      ...prev,
      answers: [...prev.answers, { id: v4(), value: "" }],
    }));
  };

  const removeAnswer = (id: string) => {
    setForm((prev) => {
      if (prev.answers.length <= 1) return prev;
      return { ...prev, answers: prev.answers.filter((answer) => answer.id !== id) };
    });
  };

  const updateAnswer = (id: string, value: string) => {
    setForm((prev) => ({
      ...prev,
      answers: prev.answers.map((answer) => (answer.id === id ? { ...answer, value } : answer)),
    }));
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
            <FieldLabel hint="Add every answer you'd accept as correct">
              Acceptable answers
            </FieldLabel>
            <div className="flex flex-col gap-2">
              {form.answers.map((answer, index) => (
                <div key={answer.id} className="flex items-center gap-1">
                  <span className="flex size-9 shrink-0 items-center justify-center font-mono text-[13px] text-muted-foreground">
                    {index + 1}.
                  </span>
                  <InputBox
                    key={`answer-${answer.id}-${formKey}`}
                    defaultContent={answer.value || null}
                    minHeight={48}
                    maxHeight={140}
                    updater={(value) => updateAnswer(answer.id, value)}
                    showToolbar={false}
                    placeholder={`Acceptable answer ${index + 1}`}
                    className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 py-2 text-[15px] leading-[1.5] transition-colors focus-within:border-foreground/60"
                  />
                  <button
                    type="button"
                    onClick={() => removeAnswer(answer.id)}
                    disabled={form.answers.length <= 1}
                    aria-label={`Delete acceptable answer ${index + 1}`}
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-destructive",
                      form.answers.length <= 1 && "opacity-40",
                    )}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addAnswer}
              className="ml-10 mt-2 flex h-11 w-[calc(100%-40px)] items-center justify-center gap-1.5 rounded-xl border border-border bg-background text-[14px] font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <Plus className="size-4" />
              Add acceptable answer
            </button>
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
