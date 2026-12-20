import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background mt-auto">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-6">
            <Logo href="/" />
            <p className="max-w-md text-[14px] text-text-secondary leading-relaxed">
              Income tax calculator and planning ledger for Bangladeshi individuals.
              Estimates are for informational purposes only and do not constitute legal
              or tax advice. Always verify final figures against the Finance Act and
              official NBR circulars.
            </p>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-[13px] font-medium text-foreground mb-3">Product</h4>
            <ul className="space-y-2 text-[14px] text-text-secondary">
              <li>
                <Link href="/calculator" className="hover:text-foreground transition-colors duration-150">
                  Calculator
                </Link>
              </li>
              <li>
                <Link href="/#slabs" className="hover:text-foreground transition-colors duration-150">
                  Tax slabs
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-foreground transition-colors duration-150">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/dashboard/compare" className="hover:text-foreground transition-colors duration-150">
                  Compare years
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-[13px] font-medium text-foreground mb-3">Account & legal</h4>
            <ul className="space-y-2 text-[14px] text-text-secondary">
              <li>
                <Link href="/login" className="hover:text-foreground transition-colors duration-150">
                  Log in
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-foreground transition-colors duration-150">
                  Create account
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-foreground transition-colors duration-150">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-foreground transition-colors duration-150">
                  Terms
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-border pt-6 text-[12px] font-mono text-muted-foreground">
          <p>2026 TaxBD</p>
          <p>Bangladesh Taka (BDT) · Not affiliated with NBR</p>
        </div>
      </div>
    </footer>
  );
}
