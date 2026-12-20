import { Suspense } from "react";
import { Navbar } from "@/components/marketing/navbar";
import { Footer } from "@/components/marketing/footer";
import { TaxCalculator } from "@/components/calculator/tax-calculator";
import { getPublishedTaxRules } from "@/lib/db/repositories";
import { getSession } from "@/lib/auth/server";
import { Skeleton } from "@/components/ui/skeleton";
import type { TaxLocation, TaxpayerCategory } from "@/types/tax";

export const metadata = {
  title: "Income Tax Calculator",
  description:
    "Free Bangladesh individual income tax calculator with instant slab-by-slab breakdown and investment rebate.",
};

async function CalculatorLoader() {
  const [rules, session] = await Promise.all([
    getPublishedTaxRules(),
    getSession(),
  ]);

  return (
    <TaxCalculator
      rules={rules}
      isAuthenticated={Boolean(session)}
      defaultCategory={session?.user.category as TaxpayerCategory | undefined}
      defaultLocation={session?.user.location as TaxLocation | undefined}
    />
  );
}

export default function CalculatorPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense fallback={<Skeleton className="h-[600px] w-full" />}>
          <CalculatorLoader />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
