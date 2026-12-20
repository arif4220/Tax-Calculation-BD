import { Suspense } from "react";
import { requireUser } from "@/lib/auth/server";
import { getUserCalculations } from "@/lib/db/repositories";
import { CompareClient } from "@/components/dashboard/compare-client";
import { Skeleton } from "@/components/ui/skeleton";

async function CompareLoader() {
  const { user } = await requireUser();
  const calculations = await getUserCalculations(user.id);
  return <CompareClient calculations={calculations} />;
}

export default function ComparePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <CompareLoader />
    </Suspense>
  );
}
