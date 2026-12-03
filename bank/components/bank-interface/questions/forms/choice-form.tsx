"use client";

import { useState } from "react";
import { v4 } from "uuid";
import { toast } from "sonner";
import { Check, Plus, Trash2 } from "lucide-react";

import FieldLabel from "@/components/design/field-label";
import Segmented from "@/components/design/segmented";
import InputBox from "@/editor/advanced-input";
import { useBank } from "@/bank/provider/bank-provider";
import type { QuestionFormProps } from "@/bank/question-types/form-registry";
import { Choice, type ChoiceSelectionMode } from "@/bank/schema/question";
import { cn } from "@/lib/utils";
import QuestionFormFooter from "../question-form-footer";
import QuestionCommonFields from "../common-fields";

type OptionState = { id: string; value: string };

type FormState = {
  options: OptionState[];
  correctIds: Set<string>;
  question: string;
  explanation: string;
  mode: ChoiceSelectionMode;
};

export default function ChoiceForm({ onDone, question, onSave, footer }: QuestionFormProps) {
  const { bank, setBank, currentFolder, currentEditingQuestion } = useBank();
  const target = question ?? currentEditingQuestion;
  const editing = target instanceof Choice ? target : null;

  const [formKey, setFormKey] = useState(0);
  const [form, setForm] = useState<FormState>(() => {
    const values = editing?.options.length ? editing.options : ["", ""];
    const options = values.map((value) => ({ id: v4(), value }));
    return {
      options,
      correctIds: new Set(
        (editing?.correctIndices ?? [])
          .map((index) => options[index]?.id)
          .filter((id): id is string => Boolean(id)),
      ),
      question: editing?.body ?? "",
      explanation: editing?.explanation ?? "",
      mode: editing?.selectionMode ?? "one",
    };
  });

  const options = form.options;

  const validate = () => {
    if (!form.question.trim()) {
      toast.error("Add the question to continue", { position: "top-right" });
      return false;
    }
    const filled = options.filter((option) => option.value.trim());
    if (filled.length < 2) {
      toast.error("A question needs at least two options", { position: "top-right" });
      return false;
    }
    const markedCount = filled.filter((option) => form.correctIds.has(option.id)).length;
    if (form.mode === "one" && markedCount !== 1) {
      toast.error("Single choice needs exactly one correct option", { position: "top-right" });
      return false;
    }
    return true;
  };

  const resetLocal = () => {
    setForm({
      options: [
        { id: v4(), value: "" },
        { id: v4(), value: "" },
      ],
      correctIds: new Set(),
      question: "",
      explanation: "",
      mode: "one",
    });
    setFormKey((key) => key + 1);
  };

  const createOrUpdateQuestion = (close: boolean) => {
    if ((!bank && !onSave) || !validate()) return;
    const filledOptions = options.filter((option) => option.value.trim());
    const correctIndices = filledOptions
      .map((option, index) => (form.correctIds.has(option.id) ? index : -1))
      .filter((index) => index >= 0);

    const details = {
      body: form.question,
      options: filledOptions.map((option) => option.value),
      correctIndices,
      selectionMode: form.mode,
      explanation: form.explanation || undefined,
    };

    if (editing) {
      const next = editing.patch(details);
      if (onSave) onSave(next);
      else if (bank) setBank(bank.patchNode({ nodeId: editing.id, patch: next }));
    } else {
      const next = new Choice({
        bankId: bank?.id ?? "",
        parentId: currentFolder?.id,
        body: details.body,
        options: details.options,
        correctIndices: details.correctIndices,
        selectionMode: details.selectionMode,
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

    toast.success(`Question ${editing ? "updated" : "added"} successfully`, { position: "top-right" });
    if (!close) resetLocal();
    onDone(close);
  };

  const addOption = () => {
    if (options.length >= 6) {
      toast.error("You can only add 6 options for now", { position: "top-right" });
      return;
    }
    setForm((prev) => ({ ...prev, options: [...prev.options, { id: v4(), value: "" }] }));
  };

  const removeOption = (id: string) => {
    setForm((prev) => {
      const correctIds = new Set(prev.correctIds);
      correctIds.delete(id);
      return {
        ...prev,
        options: prev.options.filter((option) => option.id !== id),
        correctIds,
      };
    });
  };

  const changeMode = (mode: ChoiceSelectionMode) => {
    setForm((prev) => {
      // Single choice can only keep one correct option. Preserve the first
      // marked one so switching modes never throws away the whole answer.
      if (mode === "one" && prev.correctIds.size > 1) {
        const first = prev.options.find(
          (option) => option.value.trim() && prev.correctIds.has(option.id),
        );
        return { ...prev, mode, correctIds: new Set(first ? [first.id] : []) };
      }
      return { ...prev, mode };
    });
  };

  const toggleCorrect = (id: string) => {
    setForm((prev) => {
      if (prev.mode === "one") {
        return {
          ...prev,
          correctIds: prev.correctIds.has(id) ? prev.correctIds : new Set([id]),
        };
      }
      const correctIds = new Set(prev.correctIds);
      if (correctIds.has(id)) correctIds.delete(id);
      else correctIds.add(id);
      return { ...prev, correctIds };
    });
  };

  const updateOption = (id: string, value: string) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.map((option) => (option.id === id ? { ...option, value } : option)),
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
            onExplanationChange={(content) => setForm((prev) => ({ ...prev, explanation: content }))}
            formKey={formKey}
            autoFocusStem={!editing}
          />

          <div>
            <FieldLabel hint="How the student answers">Answer mode</FieldLabel>
            <Segmented<ChoiceSelectionMode>
              value={form.mode}
              onChange={changeMode}
              options={[
                { value: "one", label: "Single choice" },
                { value: "any", label: "Multiple response" },
              ]}
              ariaLabel="Answer mode"
            />
            <p className="mt-1.5 text-[12px] leading-[1.4] text-muted-foreground">
              Multiple response accepts any number of correct options — including just one.
            </p>
          </div>

          <div>
            <FieldLabel
              hint={form.mode === "one" ? "Tick the one correct option" : "Tick every correct option"}
            >
              Answers
            </FieldLabel>
            <div className="flex flex-col gap-2">
              {options.map((option, index) => {
                const isCorrect = form.correctIds.has(option.id);
                return (
                  <div key={option.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleCorrect(option.id)}
                      aria-pressed={isCorrect}
                      aria-label={
                        isCorrect
                          ? `Option ${index + 1} is correct`
                          : `Mark option ${index + 1} as correct`
                      }
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-xl border transition-colors",
                        isCorrect
                          ? "border-correct-border bg-correct text-correct-foreground"
                          : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <Check className="size-5" />
                    </button>
                    <InputBox
                      key={`option-${option.id}-${formKey}`}
                      defaultContent={option.value || null}
                      minHeight={48}
                      maxHeight={140}
                      updater={(value) => updateOption(option.id, value)}
                      showToolbar={false}
                      placeholder={`Option ${index + 1}`}
                      className={cn(
                        "min-h-11 min-w-0 flex-1 rounded-xl border bg-card px-3 py-2 text-[15px] leading-[1.5] transition-colors",
                        isCorrect ? "border-correct-border" : "border-border focus-within:border-foreground/60",
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => removeOption(option.id)}
                      disabled={options.length <= 2}
                      aria-label={`Delete option ${index + 1}`}
                      className="flex size-11 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-destructive disabled:opacity-40"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={addOption}
              className="ml-12 mt-2 flex h-11 w-[calc(100%-48px)] items-center justify-center gap-1.5 rounded-xl border border-border bg-background text-[14px] font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <Plus className="size-4" />
              Add option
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
