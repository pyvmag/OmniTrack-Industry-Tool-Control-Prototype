"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import type { UserRole } from "@prisma/client";
import {
  LayoutDashboard,
  Wrench,
  Package,
  GitMerge,
  BarChart3,
  Settings,
  X,
  Hammer,
  RefreshCw,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["ADMIN", "STORE_MANAGER", "OPERATOR"] },
  { label: "Tool Issue", href: "/issue", icon: GitMerge, roles: ["ADMIN", "STORE_MANAGER", "OPERATOR"] },
  { label: "Usage / Resharpen", href: "/usage", icon: RefreshCw, roles: ["ADMIN", "STORE_MANAGER", "OPERATOR"] },
  { label: "GRN Inward", href: "/inventory/grn", icon: Package, roles: ["ADMIN", "STORE_MANAGER"] },
  { label: "Transfer", href: "/inventory/transfer", icon: Wrench, roles: ["ADMIN", "STORE_MANAGER"] },
  { label: "Reports", href: "/reports", icon: BarChart3, roles: ["ADMIN", "STORE_MANAGER"] },
  { label: "Master Setup", href: "/master/tools", icon: Settings, roles: ["ADMIN"] },
];

interface Props {
  role: UserRole;
}

export function AppSidebar({ role }: Props) {
  const pathname = usePathname();
  const { mobileSidebarOpen, setSidebarOpen } = useAppStore();

  const items = NAV.filter((item) => item.roles.includes(role));

  return (
    <>
      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-sidebar text-sidebar-foreground flex flex-col",
          "border-r border-sidebar-border transition-transform duration-200",
          "lg:translate-x-0 lg:static lg:z-auto",
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-sidebar-border shrink-0">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs">
              TC
            </div>
            <span className="font-semibold text-sm">Tool Control</span>
          </div>
          <button
            className="lg:hidden text-sidebar-foreground/60 hover:text-sidebar-foreground"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {items.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors min-h-[44px]",
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Role badge */}
        <div className="p-3 border-t border-sidebar-border">
          <div className="px-3 py-2 rounded-md bg-sidebar-accent/50">
            <p className="text-xs text-sidebar-foreground/50 uppercase tracking-wider">Role</p>
            <p className="text-xs font-medium text-sidebar-foreground">{role.replace("_", " ")}</p>
          </div>
        </div>
      </aside>
    </>
  );
}
