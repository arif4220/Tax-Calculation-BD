import { Suspense } from "react";
import { requireSuperAdmin } from "@/lib/auth/server";
import { getPublishedContent } from "@/lib/db/repositories";
import { ContentClient } from "@/components/admin/content-client";
import { Skeleton } from "@/components/ui/skeleton";

async function AdminContentLoader() {
  await requireSuperAdmin();
  const items = await getPublishedContent();
  return <ContentClient items={items} />;
}

export default function AdminContentPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AdminContentLoader />
    </Suspense>
  );
}
