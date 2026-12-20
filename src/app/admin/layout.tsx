import { Suspense } from "react";
import { requireSuperAdmin } from "@/lib/auth/server";
import { AppShell } from "@/components/dashboard/app-shell";
import { Skeleton } from "@/components/ui/skeleton";

async function AdminShellLoader({ children }: { children: React.ReactNode }) {
  const { user } = await requireSuperAdmin();
  return (
    <AppShell
      mode="admin"
      user={{ name: user.name, email: user.email, role: user.role }}
    >
      {children}
    </AppShell>
  );
}

export default function AdminLayout({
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
      <AdminShellLoader>{children}</AdminShellLoader>
    </Suspense>
  );
}
