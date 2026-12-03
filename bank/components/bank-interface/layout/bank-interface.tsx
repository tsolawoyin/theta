"use client";

import { useBank } from "@/bank/provider/bank-provider";
import BankAccessDenied from "./bank-access-denied";
import BankSkeleton from "./bank-skeleton";
import Panel from "./panel";

export default function BankInterface() {
  const { bank, loading, error } = useBank();

  if (loading) return <BankSkeleton />;

  if (error) {
    return (
      <div className="flex h-svh items-center justify-center p-6">
        <p
          className="max-w-md text-center text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      </div>
    );
  }

  // RLS hides private banks rather than erroring, so an unreadable link leaves
  // bank null with no error. The same state covers deleted/unknown ids.
  if (!bank) return <BankAccessDenied meta={null} />;

  return (
    <div className="h-svh min-h-0 min-w-0 flex-1 overflow-hidden">
      <Panel />
    </div>
  );
}
