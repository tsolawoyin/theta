import type { Metadata } from "next";

import BanksPage from "@/bank/components/banks/banks-page";

export const metadata: Metadata = {
  title: "Local banks",
  description: "Access every bank stored on this device.",
};

export default function Page() {
  return <BanksPage />;
}
