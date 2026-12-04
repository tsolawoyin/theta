"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { LogIn, LogOut, Monitor, Moon, Sun } from "lucide-react";

import AppHeader from "@/components/shared/app-header";
import AppShell from "@/components/shared/app-shell";
import Segmented from "@/components/design/segmented";
import { useAuth } from "@/user/provider/user-provider";
import { cn } from "@/lib/utils";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

type ThemeValue = (typeof THEME_OPTIONS)[number]["value"];

const quietRowClass =
  "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function SettingsSectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-5">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        {number}
      </p>
      <h2 className="mt-2 text-[20px] font-semibold tracking-tight sm:text-[22px]">
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const handleSignOut = async () => {
    await signOut();
    router.push("/auth/login");
  };

  const selectedTheme = (mounted && theme ? theme : "system") as ThemeValue;

  return (
    <AppShell header={<AppHeader />}>
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          Preferences
        </p>
        <h1 className="mt-3 text-[32px] font-semibold leading-[1.08] tracking-tight sm:text-[42px]">
          Settings
        </h1>

        <section className="mt-10 border-t border-border pt-8">
          <SettingsSectionHeading
            number="01 / Appearance"
            title="Theme"
            description="Choose how theta looks on this device."
          />
          <div
            className={cn(
              "w-full max-w-md",
              !mounted && "pointer-events-none opacity-60",
            )}
          >
            <Segmented
              ariaLabel="Theme"
              value={selectedTheme}
              onChange={(value) => setTheme(value)}
              className="w-full"
              options={THEME_OPTIONS.map(({ value, label, icon: Icon }) => ({
                value,
                label: (
                  <span className="flex items-center justify-center gap-2">
                    <Icon className="size-4" />
                    {label}
                  </span>
                ),
              }))}
            />
          </div>
        </section>

        <section className="mt-8 border-t border-border pt-8">
          <SettingsSectionHeading number="02 / Account" title="Account" />
          {user ? (
            <div>
              <div className="flex items-center gap-3 px-2.5 py-2">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-[13px] font-semibold text-foreground">
                  {user.username?.[0]?.toUpperCase() ?? "U"}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium">
                    {user.username}
                  </p>
                  <p className="truncate font-mono text-[12px] text-muted-foreground">
                    {user.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className={quietRowClass}
              >
                <LogOut className="size-4 shrink-0 text-muted-foreground" />
                Log out
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="px-2.5 text-[13px] text-muted-foreground">
                You&apos;re browsing without an account.
              </p>
              <Link href="/auth/login" className={quietRowClass}>
                <LogIn className="size-4 shrink-0 text-muted-foreground" />
                Log in
              </Link>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
