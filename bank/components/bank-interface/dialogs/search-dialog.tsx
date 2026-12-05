"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useApp } from "@/app/provider/app-provider";
import { useBank } from "@/bank/provider/bank-provider";
import { createBankRepository } from "@/bank/repository/bank-repository";
import type { BankQuestionSearchResult } from "@/bank/repository/bank-repository";
import { htmlToText } from "@/bank/helpers/exports";
import { questionTypeLabel } from "@/bank/question-types";
import { useUpdateSearchParams } from "@/hooks/useUpdatedSearchParams";
import { cn } from "@/lib/utils";

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded-sm bg-muted px-0.5 font-medium text-foreground">
        {text.slice(index, index + query.length)}
      </mark>
      {text.slice(index + query.length)}
    </>
  );
}

export default function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { bank, setCurrentFolder } = useBank();
  const { supabase, db } = useApp();
  const { setParams } = useUpdateSearchParams();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<BankQuestionSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setResults([]);
      setActive(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    if (!open || !bank) return;
    const needle = query.trim();
    if (!needle) {
      setResults([]);
      setLoading(false);
      return;
    }

    let activeReq = true;
    setLoading(true);
    const t = setTimeout(() => {
      const repo = createBankRepository(supabase, db);
      repo
        .searchQuestions({ bankId: bank.id, query: needle, limit: 50 })
        .then((rows) => {
          if (!activeReq) return;
          setResults(rows);
          setLoading(false);
        })
        .catch(() => {
          if (!activeReq) return;
          setResults([]);
          setLoading(false);
        });
    }, 250);

    return () => {
      activeReq = false;
      clearTimeout(t);
    };
  }, [bank, db, open, query, supabase]);

  const choose = (entry: BankQuestionSearchResult) => {
    // Navigate to the folder containing the question (root if none).
    const parentId = entry.node.parent_id ?? null;
    setCurrentFolder(null);
    setParams({ f: parentId }, { replace: false });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showOverlay={false}
        initialFocus={false}
        className="top-[8%] w-[calc(100%-2rem)] max-w-[440px] translate-y-0 gap-0 rounded-2xl p-0 sm:max-w-[520px] md:max-w-[640px] lg:max-w-[720px]"
      >
        <DialogHeader className="gap-1 border-b border-border px-5 py-4">
          <DialogTitle className="sr-only">Search questions</DialogTitle>
          <DialogDescription className="sr-only">
            Find a question anywhere in this bank.
          </DialogDescription>
          <div className="flex items-center gap-2.5">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActive((current) => Math.min(current + 1, results.length - 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActive((current) => Math.max(current - 1, 0));
                } else if (event.key === "Enter" && results[active]) {
                  event.preventDefault();
                  choose(results[active]);
                }
              }}
              placeholder="Search this bank…"
              className="h-10 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                className="-mr-2 flex min-h-11 shrink-0 items-center rounded-lg px-2 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                Clear
              </button>
            )}
          </div>
        </DialogHeader>

        <div className="max-h-[62dvh] overflow-y-auto">
          {!query.trim() ? (
            <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">
              Type to search questions in this bank.
            </p>
          ) : loading ? (
            <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">
              Searching…
            </p>
          ) : results.length === 0 ? (
            <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">
              No questions match “{query.trim()}”.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {results.map((entry, index) => (
                <li key={entry.question.node_id}>
                  <button
                    type="button"
                    onClick={() => choose(entry)}
                    onMouseEnter={() => setActive(index)}
                    className={cn(
                      "flex w-full flex-col gap-1 px-5 py-3 text-left transition-colors",
                      index === active ? "bg-muted" : "bg-transparent",
                    )}
                  >
                    <span className="line-clamp-2 text-[14px] leading-snug">
                      <Highlight
                        text={htmlToText(entry.question.body) || "Untitled question"}
                        query={query.trim()}
                      />
                    </span>
                    <span className="flex items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
                      <span className="truncate">
                        {entry.node.parent_id ? "In folder" : "Root"}
                      </span>
                      <span className="shrink-0">{questionTypeLabel(entry.question.type)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border px-5 py-2 font-mono text-[11px] text-muted-foreground">
          <span>{results.length} shown</span>
          <span>↑ ↓ to move · Enter to open</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
