"use client";

import { createContext, useContext } from "react";

import { useNewSession } from "../hooks/use-session";
import type { SessionId } from "../schema/session";

type SessionProps = ReturnType<typeof useNewSession>;

const SessionCtx = createContext<SessionProps | null>(null);

export default function SessionProvider({
  children,
  id,
}: {
  children: React.ReactNode;
  id: SessionId;
}) {
  // Provider is a way to broadcast changes
  const value = useNewSession(id);

  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionCtx);

  if (!ctx) throw new Error("useSession must be used within SessionProvider");

  return ctx;
}

// what's the benefit of useCreateSession
// hmmmm.......... . . . . . . ... . . . . .
