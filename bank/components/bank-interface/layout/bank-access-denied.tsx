"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LockIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/user/provider/user-provider";

export interface BankAuthorMeta {
  id: string;
  author_id: string;
  visibility: string;
  author_username: string;
  author_firstname: string | null;
  author_lastname: string | null;
  author_avatar_url: string | null;
  author_bio: string | null;
}

function authorName(meta: BankAuthorMeta) {
  const full =
    [meta.author_firstname, meta.author_lastname].filter(Boolean).join(" ") ||
    "";
  return full || meta.author_username || "the author";
}

/**
 * Shown when a bank link resolves to nothing the viewer may read. RLS hides
 * private banks entirely, so this doubles as the "not found" state — the copy
 * must not reveal whether the id exists or who authored it.
 */
export default function BankAccessDenied({
  meta,
}: {
  meta: BankAuthorMeta | null;
}) {
  const { user } = useAuth();
  const pathname = usePathname();
  const loginHref = `/auth/login?next=${encodeURIComponent(pathname || "/")}`;

  return (
    <main className="flex h-svh min-h-0 flex-col items-center justify-center gap-5 px-4 text-center">
      <div className="rounded-full bg-muted p-4">
        <LockIcon className="size-7 text-muted-foreground" />
      </div>

      <div className="space-y-2">
        <h2 className="text-lg font-semibold">
          {user ? "You can't open this bank" : "Sign in to open this bank"}
        </h2>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          {!user ? (
            "This bank may be private or shared only with certain people. Sign in to check whether you have access."
          ) : meta ? (
            <>
              It belongs to{" "}
              <span className="font-medium text-foreground">
                {authorName(meta)}
              </span>
              , who hasn&apos;t shared it with you yet. Ask them to add you if
              you should be able to read it.
            </>
          ) : (
            <>
              It may be private, deleted, or the link may be out of date. If
              someone shared it with you, ask them to check the bank&apos;s
              sharing settings.
            </>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          render={<Link href="/banks/browse" />}
          size="sm"
          variant="outline"
        >
          Browse banks
        </Button>
        <Button
          render={<Link href={user ? "/" : loginHref} />}
          size="sm"
          variant={user ? "ghost" : "default"}
        >
          {user ? "Go home" : "Sign in"}
        </Button>
      </div>
    </main>
  );
}
