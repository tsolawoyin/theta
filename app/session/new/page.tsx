"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { v4 } from "uuid";

import { useDb, useSupabase } from "@/app/provider/app-provider";
import { useAuth } from "@/user/provider/user-provider";
import { useLocalBanks } from "@/bank/hooks/use-local-banks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Exam from "@/session/schema/exam";
import Session, { type SessionMode } from "@/session/schema/session";
import { saveSession } from "@/session/repository/session-repository";
import { pushSessionAggregate } from "@/session/repository/sync-repository";

const DEFAULT_DURATION_MINUTES = 10;
const DEFAULT_QUESTION_COUNT = 10;

/** Fisher-Yates shuffle. Returns a new array. */
function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function toPositiveInt(value: string): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

export default function NewSessionPage() {
  const db = useDb();
  const supabase = useSupabase();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const {
    banks: localBanks,
    loading: banksLoading,
    error: banksError,
  } = useLocalBanks();

  const [mode, setMode] = useState<SessionMode>("exam");
  const [immediateFeedback, setImmediateFeedback] = useState(false);
  // Number inputs are kept as strings so the user can clear and retype them.
  const [durationInput, setDurationInput] = useState(
    String(DEFAULT_DURATION_MINUTES),
  );
  const [countInput, setCountInput] = useState(String(DEFAULT_QUESTION_COUNT));
  const [bankId, setBankId] = useState("");
  const [loaded, setLoaded] = useState<{ bankId: string; ids: string[] } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const bankOptions = useMemo(
    () =>
      (localBanks ?? []).map((bank) => ({
        value: bank.id,
        label: bank.title ?? `Bank ${bank.id.substring(0, 8)}`,
      })),
    [localBanks],
  );

  // Load the selected bank's question IDs from Dexie.
  useEffect(() => {
    if (!bankId) return;
    let cancelled = false;

    // Questions link to a bank via `bank_nodes`. Find question nodes for this
    // bank, then load their rows from the `questions` table.
    db.nodes
      .where("bank_id")
      .equals(bankId)
      .and((node) => node.kind === "question")
      .toArray()
      .then(async (nodes) => {
        const ids = nodes.map((node) => node.id);
        const questions = await db.questions.bulkGet(ids);
        if (cancelled) return;
        const questionIds = questions
          .filter((q): q is NonNullable<typeof q> => Boolean(q))
          .map((q) => q.node_id);
        setLoaded({ bankId, ids: questionIds });
      })
      .catch((error) => {
        console.error("Failed to load questions", error);
        if (!cancelled) setErrorMessage("Could not load this bank's questions.");
      });

    return () => {
      cancelled = true;
    };
  }, [db, bankId]);

  // null means "not loaded yet" (or still showing a previous bank's result).
  const questionIds = loaded && loaded.bankId === bankId ? loaded.ids : null;
  const available = questionIds?.length ?? 0;
  const questionCount = toPositiveInt(countInput);
  const duration = toPositiveInt(durationInput);

  let validationMessage: string | null = null;
  if (!authLoading && !user) validationMessage = "Sign in to create a session.";
  else if (!bankId) validationMessage = "Select a bank.";
  else if (questionIds && available === 0)
    validationMessage = "This bank has no questions on this device.";
  else if (questionCount === null)
    validationMessage = "Enter a question count of at least 1.";
  else if (mode === "exam" && duration === null)
    validationMessage = "Enter a duration of at least 1 minute.";

  const canCreate =
    !authLoading && !saving && questionIds !== null && !validationMessage;

  const create = async () => {
    if (!canCreate || !user?.id || !questionIds || questionCount === null) return;

    setSaving(true);
    setErrorMessage(null);
    try {
      const sessionId = v4();
      const bankName =
        bankOptions.find((o) => o.value === bankId)?.label ?? "Exam";
      const exam = new Exam({
        sessionId,
        name: bankName,
        questionIds: shuffle(questionIds).slice(0, questionCount),
      });

      const common = {
        id: sessionId,
        createdAt: Date.now(),
        submittedAt: null,
        exams: new Map([[exam.id, exam]]),
      };
      const session =
        mode === "study"
          ? new Session({
              ...common,
              mode: "study",
              immediateFeedback,
              durationSeconds: null,
            })
          : new Session({
              ...common,
              mode: "exam",
              immediateFeedback,
              durationSeconds: (duration ?? DEFAULT_DURATION_MINUTES) * 60,
            });

      await saveSession(db, session, user.id);

      // Sync in the background so a slow or offline network doesn't block the user.
      void pushSessionAggregate(supabase, db, session.id).catch((error) => {
        console.error("Failed to sync new session", error);
      });

      // `saving` stays true on success to prevent a double submit while navigating.
      router.push(`/session/${sessionId}`);
    } catch (error) {
      console.error("Failed to create session", error);
      setErrorMessage("Could not create the session. Please try again.");
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl items-center px-5 py-10">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Create session</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Mode</Label>
            <div className="flex gap-2">
              {(["study", "exam"] as const).map((value) => (
                <Button
                  key={value}
                  type="button"
                  className="capitalize"
                  aria-pressed={mode === value}
                  variant={mode === value ? "default" : "outline"}
                  onClick={() => setMode(value)}
                >
                  {value}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="feedback">Immediate feedback</Label>
            <Button
              id="feedback"
              type="button"
              aria-pressed={immediateFeedback}
              variant={immediateFeedback ? "default" : "outline"}
              onClick={() => setImmediateFeedback((v) => !v)}
            >
              {immediateFeedback ? "On" : "Off"}
            </Button>
          </div>

          {mode === "exam" && (
            <div className="space-y-2">
              <Label htmlFor="duration">Duration (minutes)</Label>
              <input
                id="duration"
                type="number"
                min={1}
                value={durationInput}
                onChange={(e) => setDurationInput(e.target.value)}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="bank">Bank</Label>
            <Select
              value={bankId || null}
              onValueChange={(value) => {
                setBankId(value ?? "");
                setErrorMessage(null);
              }}
              disabled={banksLoading || saving}
            >
              <SelectTrigger id="bank" className="w-full">
                <SelectValue
                  placeholder={banksLoading ? "Loading banks..." : "Select a bank"}
                />
              </SelectTrigger>
              <SelectContent>
                {bankOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {banksError && (
              <p className="text-xs text-destructive">Could not load banks.</p>
            )}
            {!banksLoading && !banksError && bankOptions.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No banks on this device yet.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="count">Number of questions</Label>
            <input
              id="count"
              type="number"
              min={1}
              max={available || undefined}
              value={countInput}
              onChange={(e) => setCountInput(e.target.value)}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            />
            {bankId && (
              <p className="text-xs text-muted-foreground">
                {questionIds === null
                  ? "Counting questions..."
                  : `${available} available. This session will use ${Math.min(questionCount ?? 0, available)}.`}
              </p>
            )}
          </div>

          {(errorMessage ?? validationMessage) && (
            <p
              role="status"
              className={`text-sm ${errorMessage ? "text-destructive" : "text-muted-foreground"}`}
            >
              {errorMessage ?? validationMessage}
            </p>
          )}

          <Button
            type="button"
            className="w-full"
            onClick={create}
            disabled={!canCreate}
          >
            {saving ? "Creating..." : "Create session"}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}