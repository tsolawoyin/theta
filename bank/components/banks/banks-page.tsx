"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Database,
  FileQuestion,
  Plus,
  Search,
} from "lucide-react";

import AppHeader from "@/components/shared/app-header";
import { useLocalBanks } from "@/bank/hooks/use-local-banks";
import type { LocalBankSummary } from "@/bank/repository/bank-repository";
import AppShell from "@/components/shared/app-shell";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import RenderContent from "@/editor/render-math";

type SourceFilter = "all" | "draft" | "cache";

const SOURCE_FILTERS: { value: SourceFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "cache", label: "Synced" },
];

const VISIBILITY_LABELS: Record<LocalBankSummary["visibility"], string> = {
  private: "Private",
  public: "Public",
  unlisted: "Link only",
};

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently updated";

  const now = new Date();
  const options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  };

  return `Updated ${new Intl.DateTimeFormat(undefined, options).format(date)}`;
}

function BankCard({ bank }: { bank: LocalBankSummary }) {
  return (
    <Link
      href={`/bank/${bank.id}`}
      className="group flex items-start justify-between gap-4 border-b border-border py-5 transition-colors hover:bg-muted/30"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 className="truncate text-[16px] font-semibold text-foreground group-hover:text-primary group-hover:underline">
            {bank.title || "Untitled bank"}
          </h2>
          <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            {VISIBILITY_LABELS[bank.visibility]}
          </span>
        </div>

        {bank.description ? (
          <RenderContent
            html={bank.description}
            className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground"
          />
        ) : (
          <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
            No description yet.
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <FileQuestion className="size-3.5" />
            {bank.questionCount}{" "}
            {bank.questionCount === 1 ? "question" : "questions"}
          </span>
          <span>{formatUpdatedAt(bank.updatedAt)}</span>
          <span className="font-mono text-[10px] uppercase tracking-wider">
            {bank.source === "draft" ? "Local draft" : "Synced copy"}
          </span>
        </div>
      </div>

      <ArrowUpRight
        aria-hidden="true"
        className="mt-1 size-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
      />
    </Link>
  );
}

export default function BanksPage() {
  const { banks, loading, error } = useLocalBanks();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<SourceFilter>("all");

  const filteredBanks = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return banks.filter((bank) => {
      if (source !== "all" && bank.source !== source) return false;
      if (!needle) return true;

      return [bank.title, bank.description, ...bank.tagNames].some((value) =>
        value.toLowerCase().includes(needle),
      );
    });
  }, [banks, query, source]);

  const hasFilters = query.trim().length > 0 || source !== "all";

  return (
    <AppShell
      header={
        <AppHeader
          title={
            <span className="truncate font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              Local banks
            </span>
          }
        />
      }
    >
      <div className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search title, description, or tags"
              aria-label="Search local banks"
              className="h-11 rounded-lg border-[1.5px] bg-card pl-9"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div
              className="flex shrink-0 overflow-hidden rounded-lg border-[1.5px]"
              role="group"
              aria-label="Filter by source"
            >
              {SOURCE_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={source === filter.value}
                  onClick={() => setSource(filter.value)}
                  className={cn(
                    "px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors",
                    source === filter.value
                      ? "bg-foreground text-background"
                      : "bg-card text-muted-foreground hover:bg-muted",
                  )}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <Link
              href="/new"
              className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-[14px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
            >
              <Plus className="size-4" />
              New bank
            </Link>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-8 rounded-lg bg-destructive/10 p-6 text-[14px] text-destructive"
          >
            <p className="font-semibold">Could not read local banks.</p>
            <p className="mt-1 text-destructive/80">{error}</p>
          </div>
        ) : loading ? (
          <div className="mt-8 border-t border-border">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-20 animate-pulse border-b border-border bg-muted/10"
                aria-hidden="true"
              />
            ))}
          </div>
        ) : filteredBanks.length > 0 ? (
          <div className="mt-8 border-t border-border">
            {filteredBanks.map((bank) => (
              <BankCard key={bank.id} bank={bank} />
            ))}
          </div>
        ) : (
          <div className="mt-8 border-t border-border py-16 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              {hasFilters ? "No matches" : "Empty library"}
            </p>
            <h2 className="mt-3 text-[22px] font-semibold tracking-tight">
              {hasFilters
                ? "Nothing here matches those filters."
                : "No local banks yet."}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
              {hasFilters
                ? "Try a different search term or switch the source filter."
                : "Create a bank to start building a question set."}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSource("all");
                }}
                className="mt-6 rounded-lg border-[1.5px] px-4 py-2 text-[13px] font-semibold transition-colors hover:bg-muted"
              >
                Clear filters
              </button>
            ) : (
              <Link
                href="/new"
                className="mt-6 inline-flex rounded-lg border-[1.5px] border-foreground bg-foreground px-4 py-2 text-[13px] font-semibold text-background transition-colors hover:bg-transparent hover:text-foreground"
              >
                Create a bank
              </Link>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
