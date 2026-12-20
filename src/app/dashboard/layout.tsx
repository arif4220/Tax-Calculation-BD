import { Suspense } from "react";
import { requireUser } from "@/lib/auth/server";
import { AppShell } from "@/components/dashboard/app-shell";
import { Skeleton } from "@/components/ui/skeleton";

async function DashboardShellLoader({ children }: { children: React.ReactNode }) {
  const { user } = await requireUser();
  return (
    <AppShell
      mode="user"
      user={{ name: user.name, email: user.email, role: user.role }}
    >
      {children}
    </AppShell>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen p-8 space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <DashboardShellLoader>{children}</DashboardShellLoader>
    </Suspense>
  );
}
