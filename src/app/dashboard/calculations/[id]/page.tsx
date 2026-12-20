import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth/server";
import {
  getPublishedTaxRules,
  getUserCalculationById,
} from "@/lib/db/repositories";
import { TaxCalculator } from "@/components/calculator/tax-calculator";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

async function CalcDetailLoader({ id }: { id: string }) {
  const [{ user }, rules] = await Promise.all([
    requireUser(),
    getPublishedTaxRules(),
  ]);
  const calc = await getUserCalculationById(user.id, id);
  if (!calc) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <div className="no-print">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/calculations">
            <ArrowLeft className="h-4 w-4" /> Back to calculations
          </Link>
        </Button>
      </div>
      <TaxCalculator
        rules={rules}
        isAuthenticated={true}
        initialId={calc._id}
        initialTitle={calc.title}
        initialInput={calc.input}
      />
    </div>
  );
}

export default async function CalculationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<Skeleton className="h-[600px] w-full" />}>
      <CalcDetailLoader id={id} />
    </Suspense>
  );
}
