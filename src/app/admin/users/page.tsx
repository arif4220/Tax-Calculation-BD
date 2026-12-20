import { Suspense } from "react";
import { requireSuperAdmin } from "@/lib/auth/server";
import { getCollection } from "@/lib/db/mongo";
import { UsersTableClient } from "@/components/admin/users-table-client";
import { Skeleton } from "@/components/ui/skeleton";

async function AdminUsersLoader() {
  await requireSuperAdmin();
  let users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    createdAt: string;
  }> = [];

  try {
    const col = await getCollection("user");
    const docs = await col.find({}).sort({ createdAt: -1 }).limit(200).toArray();
    users = docs.map((u) => ({
      id: String(u._id),
      name: String(u.name || "—"),
      email: String(u.email || "—"),
      role: String(u.role || "user"),
      status: String(u.status || "active"),
      createdAt: u.createdAt ? new Date(u.createdAt as string | Date).toISOString() : "",
    }));
  } catch {
    users = [];
  }

  return <UsersTableClient users={users} />;
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AdminUsersLoader />
    </Suspense>
  );
}
