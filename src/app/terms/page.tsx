import { Navbar } from "@/components/marketing/navbar";
import { Footer } from "@/components/marketing/footer";

export const metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto max-w-3xl flex-1 px-4 py-16 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
        <p className="text-sm text-muted-foreground">Last updated: 2026-12-20</p>
        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            TaxBD provides income tax estimates for informational and educational
            purposes only. It does not constitute legal, tax, or accounting advice and is
            not affiliated with the National Board of Revenue (NBR) of Bangladesh.
          </p>
          <p>
            Tax rules may change via Finance Acts, SROs, and NBR circulars. You are
            responsible for verifying final figures before filing your official return.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
