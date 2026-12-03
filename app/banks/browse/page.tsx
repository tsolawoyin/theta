"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";

import { useApp } from "@/app/provider/app-provider";
import { createBankRepository } from "@/bank/repository/bank-repository";
import AppHeader from "@/components/shared/app-header";
import AppShell from "@/components/shared/app-shell";
import RenderContent from "@/editor/render-math";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/user/provider/user-provider";
import { cn } from "@/lib/utils";

type BankVisibility = "public" | "private" | "unlisted";
type Scope = "all" | "mine" | "shared";

type BrowseBank = {
  id: string;
  title: string;
  description: string;
  updated_at: string;
  visibility: BankVisibility;
};

const VISIBILITY_LABELS: Record<BankVisibility, string> = {
  public: "Public",
  private: "Private",
  unlisted: "Link only",
};

const SCOPE_FILTERS: { value: Scope; label: string }[] = [
  { value: "all", label: "All" },
  { value: "mine", label: "My banks" },
  { value: "shared", label: "Shared" },
];

const headerTitle = (
  <span className="truncate font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
    Browse banks
  </span>
);

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Updated recently";

  const now = new Date();
  const options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  };

  return `Updated ${new Intl.DateTimeFormat(undefined, options).format(date)}`;
}

const requiresAuth = (scope: Scope) => scope === "mine" || scope === "shared";

function LoadingRows() {
  return (
    <div className="mt-8 border-t border-border">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-20 animate-pulse border-b border-border bg-muted/10"
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

function BankRow({ bank }: { bank: BrowseBank }) {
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
          <span>{formatUpdatedAt(bank.updated_at)}</span>
        </div>
      </div>

      <ArrowUpRight
        aria-hidden="true"
        className="mt-1 size-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
      />
    </Link>
  );
}

function BrowseFallback() {
  return (
    <AppShell header={<AppHeader title={headerTitle} />}>
      <div className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6 lg:px-8 lg:py-12">
        <LoadingRows />
      </div>
    </AppShell>
  );
}

function BrowseContent() {
  const { supabase, db } = useApp();
  const repository = useMemo(() => createBankRepository(supabase, db), [supabase, db]);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const requestedScope = searchParams.get("scope");
  const scope: Scope =
    requestedScope === "mine" || requestedScope === "shared" ? requestedScope : "all";
  const [banks, setBanks] = useState<BrowseBank[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const selectScope = (next: Scope) => {
    if (next === scope) return;

    if (requiresAuth(next) && !authLoading && !user) {
      router.replace(
        `/auth/login?next=${encodeURIComponent(`/banks/browse?scope=${next}`)}`,
      );
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    if (requiresAuth(next)) params.set("scope", next);
    else params.delete("scope");

    const search = params.toString();
    router.replace(search ? `/banks/browse?${search}` : "/banks/browse", { scroll: false });
  };

  useEffect(() => {
    if (requiresAuth(scope) && !authLoading && !user) {
      router.replace(
        `/auth/login?next=${encodeURIComponent(`/banks/browse?scope=${scope}`)}`,
      );
    }
  }, [authLoading, router, scope, user]);

  useEffect(() => {
    if (authLoading) return;
    if (requiresAuth(scope) && !user) return;

    let active = true;
    setLoading(true);
    setError(null);
    setBanks([]);

    if (scope === "shared" && user) {
      repository
        .listSharedBanks(user)
        .then((shared) => {
          if (!active) return;
          setBanks(
            shared.map((bank) => ({
              id: bank.id,
              title: bank.title,
              description: bank.description,
              updated_at: bank.updatedAt,
              visibility: bank.visibility,
            })),
          );
          setLoading(false);
        })
        .catch((cause: unknown) => {
          if (!active) return;
          setError(cause instanceof Error ? cause.message : "Could not load shared banks");
          setLoading(false);
        });

      return () => {
        active = false;
      };
    }

    const authorId = user?.id;
    const base = supabase
      .schema("qbase")
      .from("banks")
      .select("id, title, description, updated_at, visibility")
      .order("updated_at", { ascending: false })
      .limit(24);

    const request =
      scope === "all"
        ? base.eq("visibility", "public")
        : authorId
          ? base.eq("author_id", authorId)
          : null;

    if (!request) return;

    request.then(({ data, error: fetchError }) => {
      if (!active) return;
      if (fetchError) {
        setError(fetchError.message);
      } else {
        setBanks((data ?? []) as BrowseBank[]);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [authLoading, repository, scope, supabase, user]);

  const filteredBanks = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return banks;

    return banks.filter((bank) =>
      [bank.title, bank.description, VISIBILITY_LABELS[bank.visibility]]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [banks, query]);

  const hasSearch = query.trim().length > 0;
  const countLabel =
    scope === "all"
      ? `${filteredBanks.length} public banks`
      : scope === "shared"
        ? `${filteredBanks.length} banks shared with you`
        : `${filteredBanks.length} my banks`;
  const searchLabel =
    scope === "all"
      ? "Search public banks"
      : scope === "shared"
        ? "Search shared banks"
        : "Search my banks";

  return (
    <AppShell header={<AppHeader title={headerTitle} />}>
      <div className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchLabel}
              aria-label={searchLabel}
              className="h-11 rounded-lg border-[1.5px] bg-card pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex shrink-0 overflow-hidden rounded-lg border-[1.5px]"
              role="group"
              aria-label="Browse scope"
            >
              {SCOPE_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={scope === filter.value}
                  onClick={() => selectScope(filter.value)}
                  className={cn(
                    "px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors",
                    scope === filter.value
                      ? "bg-foreground text-background"
                      : "bg-card text-muted-foreground hover:bg-muted",
                  )}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              {loading ? "Loading…" : countLabel}
            </span>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-8 rounded-lg bg-destructive/10 p-6 text-[14px] text-destructive"
          >
            <p className="font-semibold">Could not load banks.</p>
            <p className="mt-1 text-destructive/80">{error}</p>
          </div>
        ) : loading || (requiresAuth(scope) && authLoading) ? (
          <LoadingRows />
        ) : filteredBanks.length > 0 ? (
          <div className="mt-8 border-t border-border">
            {filteredBanks.map((bank) => (
              <BankRow key={bank.id} bank={bank} />
            ))}
          </div>
        ) : (
          <div className="mt-8 border-t border-border py-16 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              {hasSearch
                ? "No matches"
                : scope === "all"
                  ? "Empty library"
                  : scope === "shared"
                    ? "No shared banks"
                    : "No banks yet"}
            </p>
            <h2 className="mt-3 text-[22px] font-semibold tracking-tight">
              {hasSearch
                ? "Nothing here matches that search."
                : scope === "all"
                  ? "No public banks yet."
                  : scope === "shared"
                    ? "No banks have been shared with you."
                    : "You haven’t created any banks."}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
              {hasSearch
                ? "Try a different title or description."
                : scope === "all"
                  ? "Published banks will appear here once they're shared."
                  : scope === "shared"
                    ? "When an author shares a private bank with you, it will appear here."
                    : "Banks you create will appear here, including private ones."}
            </p>
            {hasSearch ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-6 rounded-lg border-[1.5px] px-4 py-2 text-[13px] font-semibold transition-colors hover:bg-muted"
              >
                Clear search
              </button>
            ) : null}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<BrowseFallback />}>
      <BrowseContent />
    </Suspense>
  );
}
