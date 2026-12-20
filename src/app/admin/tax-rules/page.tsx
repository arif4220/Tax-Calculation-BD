import { Suspense } from "react";
import { requireSuperAdmin } from "@/lib/auth/server";
import { getAllTaxRules } from "@/lib/db/repositories";
import { TaxRulesClient } from "@/components/admin/tax-rules-client";
import { Skeleton } from "@/components/ui/skeleton";

async function AdminTaxRulesLoader() {
  await requireSuperAdmin();
  const rules = await getAllTaxRules();
  return <TaxRulesClient rules={rules} />;
}

export default function AdminTaxRulesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AdminTaxRulesLoader />
    </Suspense>
  );
}
