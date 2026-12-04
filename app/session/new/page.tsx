"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { v4 } from "uuid";

import { useDb, useSupabase } from "@/app/provider/app-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import Exam from "@/session/schema/exam";
import Session, { type SessionMode } from "@/session/schema/session";
import { saveSession } from "@/session/repository/session-repository";
import { pushSessionAggregate } from "@/session/repository/sync-repository";
import { useAuth } from "@/user/provider/user-provider";

const DEMO_QUESTION_IDS = [
  "04091d65-4d91-4377-9ce7-bafc95acf8f4",
  "419d4b2b-9886-4fe0-aa2b-2c84160c91f2",
  "79f6015b-826d-45be-b901-5a709974db77",
  "d0b28138-7f53-4efa-b1f6-fdd24f456470",
  "e4f393e7-a429-4d86-af12-e520a5ca0ba1",
  "2d087c5f-ae42-4c79-b952-4bf25a37e901",
  "a05bbaf1-363b-4cbd-9d6a-42e734aa9dc6",
  "ab889e84-18be-445d-8b74-a6468d5853b7",
];

export default function NewSessionPage() {
  const db = useDb();
  const supabase = useSupabase();
  const router = useRouter();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<SessionMode>("exam");
  const [immediateFeedback, setImmediateFeedback] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [saving, setSaving] = useState(false);

  const create = async () => {
    if (!user?.id) return;
    setSaving(true);
    try {
      const sessionId = v4();
      const exam = new Exam({
        sessionId,
        name: "Demo Exam",
        questionIds: DEMO_QUESTION_IDS,
      });
      const exams = new Map([[exam.id, exam]]);

      const session =
        mode === "study"
          ? new Session({
              id: sessionId,
              mode: "study",
              immediateFeedback,
              durationSeconds: null,
              createdAt: Date.now(),
              submittedAt: null,
              exams,
            })
          : new Session({
              id: sessionId,
              mode: "exam",
              immediateFeedback,
              durationSeconds: Math.max(1, durationMinutes) * 60,
              createdAt: Date.now(),
              submittedAt: null,
              exams,
            });

      await saveSession(db, session, user.id);

      // Local save already succeeded; a sync failure must not block the user.
      try {
        await pushSessionAggregate(supabase, db, sessionId);
      } catch (error) {
        console.error("Failed to sync new session", error);
      }

      router.push(`/session/${sessionId}`);
    } finally {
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
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : !user ? (
            <p className="text-sm text-muted-foreground">
              Sign in to create a session.
            </p>
          ) : (
            <>
              <div className="space-y-2">
                <Label>Mode</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={mode === "study" ? "default" : "outline"}
                    onClick={() => setMode("study")}
                  >
                    Study
                  </Button>
                  <Button
                    type="button"
                    variant={mode === "exam" ? "default" : "outline"}
                    onClick={() => setMode("exam")}
                  >
                    Exam
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="if">Immediate feedback</Label>
                <Button
                  id="if"
                  type="button"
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
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value || 1))}
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  />
                </div>
              )}

              <Button type="button" className="w-full" onClick={create} disabled={saving}>
                {saving ? "Creating..." : "Create session"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
