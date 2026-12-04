"use client";

import { useEffect, useState } from "react";

import type Session from "@/session/schema/session";

export interface SessionTimer {
  remainingSeconds: number | null;
  usedFraction: number;
}

export function useSessionTimer(session: Session | null): SessionTimer {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  if (!session || !session.durationSeconds || now === null) {
    return { remainingSeconds: null, usedFraction: 0 };
  }

  const submittedAt = session.submittedAt ?? now;
  const elapsedSeconds = Math.max(
    0,
    (submittedAt - session.createdAt) / 1000,
  );
  const remainingSeconds = Math.max(
    0,
    session.durationSeconds - elapsedSeconds,
  );
  const usedFraction = Math.min(
    1,
    Math.max(0, elapsedSeconds / session.durationSeconds),
  );

  return { remainingSeconds, usedFraction };
}

export function formatDuration(totalSeconds: number | null): string {
  if (totalSeconds === null) return "--:--:--";

  const seconds = Math.floor(totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;

  return [hours, minutes, remainder]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}
