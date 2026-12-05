"use client";

import { ChevronDown, ChevronRight, Library } from "lucide-react";

import type Bank from "@/bank/schema/bank";
import { Checkbox } from "@/components/ui/checkbox";
import BankNodeTree from "./bank-node-tree";

export default function BankList({
  banks,
  loading,
  error,
  expandedBankIds,
  onToggleBank,
  selectedBankIds,
  selectedFolderIds,
  onToggleBankSelection,
  onToggleFolderSelection,
}: {
  banks: Bank[];
  loading: boolean;
  error: string | null;
  expandedBankIds: ReadonlySet<string>;
  onToggleBank: (bankId: string) => void;
  selectedBankIds: ReadonlySet<string>;
  selectedFolderIds: ReadonlySet<string>;
  onToggleBankSelection: (bankId: string) => void;
  onToggleFolderSelection: (folderId: string) => void;
}) {
  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading local banks...</p>;
  }

  if (error) {
    return (
      <p className="text-sm text-destructive" role="alert">
        {error}
      </p>
    );
  }

  if (banks.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
        <Library className="mx-auto mb-2 size-5 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">No local banks</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Banks saved on this device will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {banks.map((bank) => {
        const expanded = expandedBankIds.has(bank.id);
        const selected = selectedBankIds.has(bank.id);
        return (
          <div
            key={bank.id}
            className="overflow-hidden rounded-[20px] border border-border bg-background"
          >
            <div className="flex min-h-[60px] items-center gap-3 px-3.5 hover:bg-muted/40">
              <Checkbox
                checked={selected}
                onCheckedChange={() => onToggleBankSelection(bank.id)}
                aria-label={`Select ${bank.title || "bank"}`}
              />
              <button
                type="button"
                onClick={() => onToggleBank(bank.id)}
                className="flex min-w-0 flex-1 items-center gap-2.5 self-stretch text-left"
                aria-expanded={expanded}
              >
                <span className="min-w-0 flex-1 truncate text-[17px] font-bold text-foreground">
                  {bank.title || "Untitled bank"}
                </span>
                {expanded ? (
                  <ChevronDown className="size-[18px] shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronRight className="size-[18px] shrink-0 text-muted-foreground" />
                )}
              </button>
            </div>

            {expanded && (
              <div className="border-t border-border/60 bg-muted/10">
                <BankNodeTree
                  nodes={bank.nodes}
                  bankSelected={selected}
                  selectedFolderIds={selectedFolderIds}
                  onToggleFolderSelection={onToggleFolderSelection}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
