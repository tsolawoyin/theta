"use client";

import SessionProvider from "../provider/session-provider";
import SessionUI from "./interface/session-ui";

export default function SessionPage() {
  return (
    <SessionProvider id="">
      <SessionUI />
    </SessionProvider>
  );
}
