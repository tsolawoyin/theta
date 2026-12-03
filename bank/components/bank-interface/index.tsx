"use client";

import BankProvider from "@/bank/provider/bank-provider";
import BankEditor from "./layout/bank-interface";

export default function BankInterface({ bankId }: { bankId: string }) {
  return (
    <BankProvider bankId={bankId}>
      <BankEditor />
    </BankProvider>
  );
}
