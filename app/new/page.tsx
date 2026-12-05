import type { Metadata } from "next";

import CreateBank from "@/bank/components/new/create-bank";

export const metadata: Metadata = {
  title: "New bank",
};

export default function Page() {
  return <CreateBank />;
}
