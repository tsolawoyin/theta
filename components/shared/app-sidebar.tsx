"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Settings2, X } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { useAuth } from "@/user/provider/user-provider";
import { useAutoDownloadOwnBanks } from "@/bank/hooks/use-auto-download-own-banks";

type NavItem = {
  title: string;
  url: string;
  isActive: (pathname: string) => boolean;
};

const navItems: NavItem[] = [
  {
    title: "Home",
    url: "/",
    isActive: (pathname) => pathname === "/",
  },
  {
    title: "My banks",
    url: "/banks",
    isActive: (pathname) =>
      pathname === "/banks" ||
      pathname === "/new" ||
      (pathname.startsWith("/bank/") && !pathname.includes("/print")),
  },
  {
    title: "Browse",
    url: "/banks/browse",
    isActive: (pathname) =>
      pathname === "/banks/browse" || pathname.startsWith("/banks/browse/"),
  },
  {
    title: "New session",
    url: "/session/new",
    isActive: (pathname) => pathname === "/session/new",
  },
];

const rowClass =
  "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-[14px] font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring";
const activeRowClass =
  "bg-sidebar-accent font-semibold text-sidebar-accent-foreground";
const labelClass =
  "px-2.5 pb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground";

function isSidebarRoute(pathname: string) {
  return !pathname.startsWith("/auth") && !pathname.includes("/print");
}

export default function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { isMobile, setOpen, setOpenMobile } = useSidebar();
  // Auto-download own banks from Supabase into Dexie once a user is active.
  useAutoDownloadOwnBanks();

  const closeSidebar = () => {
    if (isMobile) setOpenMobile(false);
    else setOpen(false);
  };

  const handleNavigate = () => {
    if (isMobile) setOpenMobile(false);
  };

  const handleSignOut = async () => {
    await signOut();
    closeSidebar();
    router.push("/auth/login");
  };

  if (!isSidebarRoute(pathname)) return null;

  const settingsActive = pathname.startsWith("/settings");

  return (
    <Sidebar
      collapsible="offcanvas"
      className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground"
    >
      <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            onClick={handleNavigate}
            className="flex min-h-10 items-center gap-2.5 rounded-lg px-1.5 text-sidebar-foreground transition-colors hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
            aria-label="theta home"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-sidebar-foreground font-mono text-[13px] font-semibold text-sidebar">t</span>
            <span className="text-[18px] font-semibold tracking-tight">theta</span>
          </Link>
          <button
            type="button"
            onClick={closeSidebar}
            className="flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
            aria-label="Close menu"
          >
            <X className="size-4" />
          </button>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4">
        <nav aria-label="Workspace" className="flex flex-col">
          <p className={labelClass}>Workspace</p>
          {navItems.map((item) => {
            const active = item.isActive(pathname);

            return (
              <Link
                key={item.url}
                href={item.url}
                onClick={handleNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(rowClass, active && activeRowClass)}
              >
                {item.title}
              </Link>
            );
          })}
        </nav>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-3 py-3">
        <div className="flex flex-col">
          <p className={labelClass}>Account</p>
          {user && (
            <div className="flex items-center gap-2.5 px-2.5 py-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent font-mono text-[12px] font-semibold text-sidebar-accent-foreground">
                {user.username?.[0]?.toUpperCase() ?? "U"}
              </span>
              <div className="min-w-0">
                <div className="truncate text-[13px] font-medium">
                  {user.username}
                </div>
                <div className="truncate font-mono text-[11px] text-muted-foreground">
                  {user.email}
                </div>
              </div>
            </div>
          )}

          <Link
            href="/settings"
            onClick={handleNavigate}
            aria-current={settingsActive ? "page" : undefined}
            className={cn(rowClass, settingsActive && activeRowClass)}
          >
            <Settings2 className="size-4 shrink-0 text-muted-foreground" />
            Settings
          </Link>

          {user ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className={cn(rowClass, "w-full text-left")}
            >
              <LogOut className="size-4 shrink-0 text-muted-foreground" />
              Log out
            </button>
          ) : (
            <Link
              href="/auth/login"
              onClick={handleNavigate}
              className={rowClass}
            >
              <LogOut className="size-4 shrink-0 text-muted-foreground" />
              Log in
            </Link>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
