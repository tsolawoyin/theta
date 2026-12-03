"use client";

import { useState } from "react";
import { Check, Copy, Link2, Loader2, Search, UserPlus, X } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useActiveBank } from "@/bank/provider/bank-provider";
import { useBankShares } from "@/bank/hooks/use-bank-shares";
import type { ShareUser } from "@/bank/repository/bank-repository";
import { useAuth } from "@/user/provider/user-provider";

export default function ShareDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { bank, isOwner } = useActiveBank();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const access = useBankShares(
    open && isOwner ? (bank?.id ?? null) : null,
  );

  if (!bank) return null;

  const isPublic = bank.visibility === "public";
  // Public banks are readable by everyone, so anyone may pass the link along.
  // Private banks keep the link to their author: recipients can't re-share.
  const canCopyLink = isOwner || isPublic;
  const path = `/bank/${bank.id}`;
  const url = typeof window === "undefined" ? path : `${window.location.origin}${path}`;

  const description = isPublic
    ? null
    : isOwner
      ? "People you choose can read this bank. They can't edit it."
      : "Only the bank author can manage who has access.";

  const candidates = access.results.filter(
    (candidate) =>
      candidate.id !== user?.id &&
      !access.shares.some((share) => share.id === candidate.id),
  );

  const handleAdd = async (candidate: ShareUser) => {
    if (await access.add(candidate)) {
      toast.success(`Shared with ${candidate.username}`);
    }
  };

  const handleRemove = async (share: ShareUser) => {
    if (await access.remove(share.id)) {
      toast.success(`Removed ${share.username}`);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Couldn't copy link");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showOverlay={false}
        className="w-[calc(100%-2rem)] max-w-[420px] gap-4 rounded-2xl p-5 sm:max-w-[460px] md:max-w-[520px]"
      >
        <DialogHeader className="gap-1">
          <DialogTitle className="text-[18px] font-semibold">Share bank</DialogTitle>
          {description && (
            <DialogDescription className="text-[13px] text-muted-foreground">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>

        {canCopyLink && (
          <div className="flex flex-col gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              <Link2 className="size-3.5" />
              Bank link
            </span>
            <p className="break-all rounded-lg border border-border bg-muted/30 px-3 py-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
              {url}
            </p>
            <button
              type="button"
              onClick={() => void copyLink()}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border text-[13px] font-semibold transition-colors hover:bg-muted"
            >
              {copied ? (
                <Check className="size-4 text-correct-foreground" />
              ) : (
                <Copy className="size-4" />
              )}
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        )}

        {!isOwner ? (
          isPublic ? null : (
            <p className="py-3 text-[13px] text-muted-foreground">
              Ask the author if you need access to this bank.
            </p>
          )
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <label
                htmlFor="share-user-search"
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
              >
                Add people
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="share-user-search"
                  type="search"
                  value={access.query}
                  onChange={(event) => access.setQuery(event.target.value)}
                  placeholder="Search by username"
                  className="h-11 rounded-lg border-[1.5px] bg-card pl-9"
                />
              </div>

              {access.query.trim() && (
                <div className="max-h-44 overflow-y-auto rounded-lg border border-border">
                  {access.searching ? (
                    <p className="flex items-center gap-2 px-3 py-3 text-[13px] text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" />
                      Searching…
                    </p>
                  ) : candidates.length > 0 ? (
                    candidates.map((candidate) => {
                      const busy = access.busyIds.has(candidate.id);
                      return (
                        <div
                          key={candidate.id}
                          className="flex items-center gap-2 border-b border-border px-3 py-2 last:border-b-0"
                        >
                          <span className="min-w-0 flex-1 truncate text-[13px]">
                            {candidate.username}
                          </span>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleAdd(candidate)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-[12px] font-semibold transition-colors hover:bg-muted disabled:opacity-40"
                          >
                            {busy ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <UserPlus className="size-3.5" />
                            )}
                            Add
                          </button>
                        </div>
                      );
                    })
                  ) : (
                    <p className="px-3 py-3 text-[13px] text-muted-foreground">
                      No users found.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                People with access
              </span>

              {access.loading ? (
                <p className="flex items-center gap-2 py-2 text-[13px] text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  Loading…
                </p>
              ) : access.shares.length === 0 ? (
                <p className="py-2 text-[13px] text-muted-foreground">
                  No one yet. Search above to give someone read access.
                </p>
              ) : (
                <div className="max-h-52 overflow-y-auto rounded-lg border border-border">
                  {access.shares.map((share) => {
                    const busy = access.busyIds.has(share.id);
                    return (
                      <div
                        key={share.id}
                        className="flex items-center gap-2 border-b border-border px-3 py-2 last:border-b-0"
                      >
                        <span className="min-w-0 flex-1 truncate text-[13px]">
                          {share.username}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRemove(share)}
                          aria-label={`Remove ${share.username}`}
                          className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
                        >
                          {busy ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <X className="size-4" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {access.error && (
              <p
                role="alert"
                className="rounded-lg bg-destructive/10 px-3 py-2 text-[13px] text-destructive"
              >
                {access.error}
              </p>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
