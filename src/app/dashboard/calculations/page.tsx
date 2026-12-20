import { Suspense } from "react";
import { requireUser } from "@/lib/auth/server";
import { getUserCalculations } from "@/lib/db/repositories";
import { CalculationsListClient } from "@/components/dashboard/calculations-list-client";
import { Skeleton } from "@/components/ui/skeleton";

async function CalculationsLoader() {
  const { user } = await requireUser();
  const calculations = await getUserCalculations(user.id);
  return <CalculationsListClient calculations={calculations} />;
}

export default function CalculationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <CalculationsLoader />
    </Suspense>
  );
}
