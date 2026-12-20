"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Calculator,
  FileSpreadsheet,
  GitCompare,
  User,
  Settings,
  ShieldCheck,
  Users,
  BookOpen,
  FileText,
  History,
  BarChart3,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/format";
import { signOut } from "@/lib/auth/client";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const USER_NAV: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Calculations", href: "/dashboard/calculations", icon: FileSpreadsheet },
  { label: "New calculation", href: "/dashboard/calculations/new", icon: Calculator },
  { label: "Compare", href: "/dashboard/compare", icon: GitCompare },
  { label: "Profile and TIN", href: "/dashboard/profile", icon: User },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

const ADMIN_NAV: NavItem[] = [
  { label: "Analytics", href: "/admin", icon: BarChart3 },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Tax rules", href: "/admin/tax-rules", icon: BookOpen },
  { label: "Calculations", href: "/admin/calculations", icon: FileSpreadsheet },
  { label: "Content", href: "/admin/content", icon: FileText },
  { label: "Audit logs", href: "/admin/audit-logs", icon: History },
];

interface AppShellProps {
  mode: "user" | "admin";
  user: {
    name: string;
    email: string;
    role: "user" | "super_admin";
  };
  children: React.ReactNode;
}

export function AppShell({ mode, user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navItems = mode === "admin" ? ADMIN_NAV : USER_NAV;

  async function handleSignOut() {
    try {
      await signOut();
      toast.success("Signed out");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out");
    }
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "no-print fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border bg-sidebar transition-[width,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] lg:static",
          collapsed ? "w-16" : "w-60",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          {!collapsed && <Logo href={mode === "admin" ? "/admin" : "/dashboard"} />}
          <Button
            variant="ghost"
            size="icon"
            className="hidden lg:inline-flex h-8 w-8 text-muted-foreground"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.5} />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-8 w-8 text-muted-foreground"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {!collapsed && (
            <p className="px-2 pb-2 text-[12px] text-muted-foreground">
              {mode === "admin" ? "Administration" : "Workspace"}
            </p>
          )}
          <div className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" &&
                  item.href !== "/admin" &&
                  pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex h-9 items-center gap-2.5 rounded-lg px-2 text-[14px] transition-colors duration-150",
                    active
                      ? "bg-card text-foreground font-medium border border-border dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      : "text-text-secondary hover:bg-card/60 hover:text-foreground border border-transparent",
                    collapsed && "justify-center px-0"
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-primary" : "text-muted-foreground"
                    )}
                    strokeWidth={1.5}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>

          {user.role === "super_admin" && (
            <div className="mt-6 pt-4 border-t border-border">
              {!collapsed && (
                <p className="px-2 pb-2 text-[12px] text-muted-foreground">
                  Switch view
                </p>
              )}
              <Link
                href={mode === "admin" ? "/dashboard" : "/admin"}
                className={cn(
                  "flex h-9 items-center gap-2.5 rounded-lg px-2 text-[14px] text-text-secondary hover:bg-card/60 hover:text-foreground transition-colors duration-150",
                  collapsed && "justify-center px-0"
                )}
                title={mode === "admin" ? "User workspace" : "Admin console"}
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                {!collapsed && (
                  <span>
                    {mode === "admin" ? "User workspace" : "Admin console"}
                  </span>
                )}
              </Link>
            </div>
          )}
        </nav>

        <div className="border-t border-border p-3">
          {!collapsed && (
            <div className="mb-2 px-2">
              <p className="truncate text-[13px] font-medium text-foreground">
                {user.name}
              </p>
              <p className="truncate text-[12px] text-muted-foreground">
                {user.email}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className={cn(
              "flex h-8 w-full items-center gap-2 rounded-lg px-2 text-[13px] text-muted-foreground hover:bg-card/60 hover:text-destructive transition-colors duration-150 cursor-pointer",
              collapsed && "justify-center px-0"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border bg-background/92 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-8 w-8"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            </Button>
            <span className="text-[13px] text-muted-foreground hidden sm:inline">
              {mode === "admin" ? "Administration" : "Taxpayer workspace"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/calculator"
              className="hidden sm:inline-block px-2 py-1 text-[13px] text-text-secondary hover:text-foreground transition-colors duration-150"
            >
              Public calculator
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
