import { SidebarInset } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

/**
 * App-shell layout: the header stays at the top of the sidebar's main region
 * and only the content below it scrolls.
 */
export default function AppShell({
  header,
  children,
  contentClassName,
}: {
  header: React.ReactNode;
  children: React.ReactNode;
  contentClassName?: string;
}) {
  return (
    <SidebarInset className="h-dvh min-h-0 overflow-hidden">
      {header}
      <div className={cn("min-h-0 flex-1 overflow-y-auto scrollbar-none", contentClassName)}>
        {children}
      </div>
    </SidebarInset>
  );
}
