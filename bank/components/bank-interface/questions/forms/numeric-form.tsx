"use client";

import { useState } from "react";
import { toast } from "sonner";

import FieldLabel from "@/components/design/field-label";
import { Input } from "@/components/ui/input";
import { useBank } from "@/bank/provider/bank-provider";
import type { QuestionFormProps } from "@/bank/question-types/form-registry";
import { Numeric } from "@/bank/schema/question";
import QuestionFormFooter from "../question-form-footer";
import QuestionCommonFields from "../common-fields";

type FormState = {
  question: string;
  explanation: string;
  correctValue: string;
  tolerance: string;
};

export default function NumericForm({ onDone, question, onSave, footer }: QuestionFormProps) {
  const { bank, setBank, currentFolder, currentEditingQuestion } = useBank();

  const target = question ?? currentEditingQuestion;
  const editing = target instanceof Numeric ? target : null;

  const [formKey, setFormKey] = useState(0);
  const [form, setForm] = useState<FormState>(() => ({
    question: target?.body ?? "",
    explanation: target?.explanation ?? "",
    correctValue: editing ? String(editing.correctValue) : "",
    tolerance: editing ? String(editing.tolerance) : "0",
  }));

  const validate = () => {
    if (!form.question.trim()) {
      toast.error("Add the question to continue", { position: "top-right" });
      return false;
    }
    const value = Number(form.correctValue);
    if (form.correctValue.trim() === "" || !Number.isFinite(value)) {
      toast.error("Add a valid correct value", { position: "top-right" });
      return false;
    }
    const tolerance = form.tolerance.trim() === "" ? 0 : Number(form.tolerance);
    if (!Number.isFinite(tolerance) || tolerance < 0) {
      toast.error("Tolerance must be zero or a positive number", {
        position: "top-right",
      });
      return false;
    }
    return true;
  };

  const resetLocal = () => {
    setForm({ question: "", explanation: "", correctValue: "", tolerance: "0" });
    setFormKey((key) => key + 1);
  };

  const createOrUpdateQuestion = (close: boolean) => {
    if ((!bank && !onSave) || !validate()) return;

    const details = {
      body: form.question,
      correctValue: Number(form.correctValue),
      tolerance: form.tolerance.trim() === "" ? 0 : Number(form.tolerance),
      explanation: form.explanation || undefined,
    };

    if (editing) {
      const next = editing.patch(details);
      if (onSave) onSave(next);
      else if (bank) setBank(bank.patchNode({ nodeId: editing.id, patch: next }));
    } else {
      const next = new Numeric({
        bankId: bank?.id ?? "",
        parentId: currentFolder?.id,
        body: details.body,
        correctValue: details.correctValue,
        tolerance: details.tolerance,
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel hint="The exact numeric answer">Correct value</FieldLabel>
              <Input
                type="number"
                step="any"
                value={form.correctValue}
                onChange={(ev) => setForm((prev) => ({ ...prev, correctValue: ev.target.value }))}
                placeholder="e.g. 42"
                className="h-11 rounded-xl border border-input bg-card px-4 text-[15px] transition-colors focus-visible:border-foreground/60 focus-visible:outline-none"
              />
            </div>
            <div>
              <FieldLabel hint="How far off still counts as correct; 0 means exact">
                Tolerance
              </FieldLabel>
              <Input
                type="number"
                step="any"
                min="0"
                value={form.tolerance}
                onChange={(ev) => setForm((prev) => ({ ...prev, tolerance: ev.target.value }))}
                className="h-11 rounded-xl border border-input bg-card px-4 text-[15px] transition-colors focus-visible:border-foreground/60 focus-visible:outline-none"
              />
            </div>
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
