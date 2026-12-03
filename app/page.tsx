"use client";

import Link from "next/link";
import { type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Database,
  FileQuestion,
  PenLine,
  Plus,
} from "lucide-react";

import AppHeader from "@/components/shared/app-header";
import AppShell from "@/components/shared/app-shell";
import type { LocalBankSummary } from "@/bank/repository/bank-repository";
import { useLocalBanks } from "@/bank/hooks/use-local-banks";
import RenderContent from "@/editor/render-math";
import { useAuth } from "@/user/provider/user-provider";
import { timeAgo } from "@/lib/utils";

const headerTitle = (
  <span className="truncate font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
    Home
  </span>
);

const sectionLabelClass =
  "font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground";

const primaryClass =
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const quietLinkClass =
  "inline-flex h-11 items-center gap-2 rounded-lg px-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const BENEFITS = [
  {
    icon: FileQuestion,
    title: "Five question types",
    body: "MCQs, true/false, multiple response, numeric, and short answer — each with its own editor.",
  },
  {
    icon: Database,
    title: "Local-first by default",
    body: "Drafts stay on this device as you work.",
  },
  {
    icon: BookOpenCheck,
    title: "Built for study",
    body: "Open a bank, work through folders, check answers, and export or print a clean copy.",
  },
];

const START_STEPS = [
  {
    title: "Name the bank",
    body: "Give it a title, a short description, and a visibility you’re comfortable with.",
  },
  {
    title: "Add questions",
    body: "Write them by hand or paste from AI, then organize them into folders.",
  },
  {
    title: "Publish when you're ready",
    body: "Publishing syncs. Visibility stays as chosen.",
  },
];

const VISIBILITY_LABELS: Record<LocalBankSummary["visibility"], string> = {
  public: "Public",
  private: "Private",
  unlisted: "Link only",
};

function updatedLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Edited recently";
  return `Edited ${timeAgo(date)}`;
}

function HomeIntro({
  eyebrow,
  title,
  description,
  primary,
  secondary,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  primary: ReactNode;
  secondary?: ReactNode;
}) {
  return (
    <section>
      {eyebrow ? <p className={sectionLabelClass}>{eyebrow}</p> : null}
      <h1 className="mt-4 max-w-2xl text-[36px] font-semibold leading-[1.05] tracking-tight sm:text-[48px] lg:text-[56px]">
        {title}
      </h1>
      <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
        {description}
      </p>
      <div className="mt-7 flex flex-wrap items-center gap-2">
        {primary}
        {secondary}
      </div>
    </section>
  );
}

function RowListSection({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-12 border-t border-border pt-6">
      <p className={sectionLabelClass}>{label}</p>
      <div className="mt-2 divide-y divide-border">{children}</div>
    </section>
  );
}

function HomeBankRow({ bank }: { bank: LocalBankSummary }) {
  return (
    <Link
      href={`/bank/${bank.id}`}
      className="group flex items-start justify-between gap-4 py-4 transition-colors hover:bg-muted/30"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="truncate text-[15px] font-semibold text-foreground group-hover:text-primary group-hover:underline">
            {bank.title || "Untitled bank"}
          </h3>
          <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            {VISIBILITY_LABELS[bank.visibility]}
          </span>
        </div>

        {bank.description ? (
          <RenderContent
            html={bank.description}
            className="mt-1 line-clamp-1 text-[13px] leading-relaxed text-muted-foreground"
          />
        ) : null}

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <FileQuestion className="size-3.5" />
            {bank.questionCount} {bank.questionCount === 1 ? "question" : "questions"}
          </span>
          <span>{updatedLabel(bank.updatedAt)}</span>
          <span className="font-mono text-[10px] uppercase tracking-wider">
            {bank.source === "draft" ? "Local draft" : "Synced copy"}
          </span>
        </div>
      </div>

      <ArrowUpRight
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
      />
    </Link>
  );
}

function HomeSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-3 w-28 animate-pulse rounded bg-muted" />
      <div className="mt-5 h-10 w-full max-w-xl animate-pulse rounded bg-muted" />
      <div className="mt-4 h-4 w-full max-w-lg animate-pulse rounded bg-muted" />
      <div className="mt-8 border-t border-border">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-20 animate-pulse border-b border-border bg-muted/10"
          />
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const { user, loading: authLoading } = useAuth();
  const { banks, loading: banksLoading, error } = useLocalBanks();

  const signedIn = Boolean(user);
  const hasBanks = banks.length > 0;
  const displayName = user?.username?.trim() || "there";

  if (authLoading || banksLoading) {
    return (
      <AppShell header={<AppHeader title={headerTitle} />}>
        <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-8 sm:px-6 lg:px-8 lg:pt-12">
          <HomeSkeleton />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell header={<AppHeader title={headerTitle} />}>
      <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-8 sm:px-6 lg:px-8 lg:pt-12">
        {error && signedIn ? (
          <div
            role="alert"
            className="mb-8 rounded-lg bg-destructive/10 p-4 text-[13px] text-destructive"
          >
            <p className="font-semibold">Could not read your local library.</p>
            <p className="mt-1 text-destructive/80">{error}</p>
          </div>
        ) : null}

        {hasBanks ? (
          <>
            <HomeIntro
              title={signedIn ? `Welcome back, ${displayName}` : "Your library is ready"}
              description="Pick up where you left off."
              primary={
                signedIn ? (
                  <Link href="/new" className={primaryClass}>
                    <Plus className="size-4" />
                    New bank
                  </Link>
                ) : (
                  <Link href="/banks" className={primaryClass}>
                    Open local banks
                    <ArrowRight className="size-4" />
                  </Link>
                )
              }
              secondary={
                <>
                  <Link href="/banks" className={quietLinkClass}>
                    All banks
                  </Link>
                  <Link href="/banks/browse" className={quietLinkClass}>
                    Browse
                  </Link>
                  {signedIn ? null : (
                    <Link
                      href={`/auth/login?next=${encodeURIComponent("/new")}`}
                      className={quietLinkClass}
                    >
                      Sign in to create
                    </Link>
                  )}
                </>
              }
            />

            <RowListSection label="Continue">
              <HomeBankRow bank={banks[0]} />
            </RowListSection>

            {banks.length > 1 ? (
              <RowListSection label="Recent banks">
                {banks.slice(1, 5).map((bank) => (
                  <HomeBankRow key={bank.id} bank={bank} />
                ))}
              </RowListSection>
            ) : null}
          </>
        ) : signedIn ? (
          <>
            <HomeIntro
              title={`Welcome, ${displayName}`}
              description="Start with one bank. Add questions when you're ready."
              primary={
                <Link href="/new" className={primaryClass}>
                  <PenLine className="size-4" />
                  Create your first bank
                </Link>
              }
              secondary={
                <Link href="/banks/browse" className={quietLinkClass}>
                  Browse public banks
                </Link>
              }
            />

            <RowListSection label="Start here">
              {START_STEPS.map((step, index) => (
                <div key={step.title} className="flex gap-4 py-4">
                  <span className="pt-0.5 font-mono text-[11px] text-muted-foreground">
                    0{index + 1}
                  </span>
                  <div>
                    <h2 className="text-[14px] font-medium">{step.title}</h2>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </RowListSection>
          </>
        ) : (
          <>
            <HomeIntro
              eyebrow="Home of questions"
              title="A quiet place for your questions."
              description="Build question banks, study them, and keep a copy on this device."
              primary={
                <Link href="/banks/browse" className={primaryClass}>
                  Browse public banks
                  <ArrowRight className="size-4" />
                </Link>
              }
              secondary={
                <Link
                  href={`/auth/login?next=${encodeURIComponent("/new")}`}
                  className={quietLinkClass}
                >
                  Sign in to create
                </Link>
              }
            />

            <RowListSection label="Why Qbase">
              {BENEFITS.map(({ icon: Icon, title, body }) => (
                <div key={title} className="flex gap-4 py-4">
                  <Icon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  />
                  <div>
                    <h2 className="text-[14px] font-medium">{title}</h2>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                      {body}
                    </p>
                  </div>
                </div>
              ))}
            </RowListSection>
          </>
        )}
      </div>
    </AppShell>
  );
}
