"use client";

import SessionProvider from "../provider/session-provider";
import SessionUI from "./interface/session-ui";

export default function SessionPage({ id }: { id: string }) {
  return (
    <SessionProvider id={id}>
      <SessionUI />
    </SessionProvider>
  );
}
