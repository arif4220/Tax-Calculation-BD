import { Suspense } from "react";
import { requireUser } from "@/lib/auth/server";
import { getPublishedTaxRules } from "@/lib/db/repositories";
import { TaxCalculator } from "@/components/calculator/tax-calculator";
import { Skeleton } from "@/components/ui/skeleton";
import type { TaxLocation, TaxpayerCategory } from "@/types/tax";

async function NewCalcLoader() {
  const [{ user }, rules] = await Promise.all([
    requireUser(),
    getPublishedTaxRules(),
  ]);

  return (
    <TaxCalculator
      rules={rules}
      isAuthenticated={true}
      defaultCategory={user.category as TaxpayerCategory | undefined}
      defaultLocation={user.location as TaxLocation | undefined}
    />
  );
}

export default function NewCalculationPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[600px] w-full" />}>
      <NewCalcLoader />
    </Suspense>
  );
}
