"use client";

import { Menu } from "lucide-react";

import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export default function MenuButton({ className }: { className?: string }) {
  const { isMobile, open, setOpen, setOpenMobile } = useSidebar();

  // On desktop the sidebar has its own close button, so the opener is only
  // useful once the sidebar is closed.
  if (!isMobile && open) return null;

  const openSidebar = () => {
    if (isMobile) setOpenMobile(true);
    else setOpen(true);
  };

  return (
    <button
      type="button"
      onClick={openSidebar}
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
      aria-label="Open menu"
    >
      <Menu className="size-5" />
    </button>
  );
}
