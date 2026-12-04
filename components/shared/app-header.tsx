"use client";

import type { ReactNode } from "react";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

type AppHeaderProps = {
  title?: ReactNode;
  className?: string;
};

export default function AppHeader({ title, className }: AppHeaderProps) {
  return (
    <header
      className={cn(
        "flex min-h-0 shrink-0 items-center gap-3 p-3 pb-4.5 pr-5 pt-[calc(1.125rem+var(--safe-area-top,0px))]",
        title ? "justify-between" : "justify-end",
        className,
      )}
    >
      {title ? (
        <div className="min-w-0 flex-1 text-sm font-medium text-foreground">
          {title}
        </div>
      ) : null}
      {/* Restored sidebar trigger */}
      <SidebarTrigger />
    </header>
  );
}
