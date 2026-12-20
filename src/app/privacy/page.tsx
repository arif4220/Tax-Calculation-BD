import { Navbar } from "@/components/marketing/navbar";
import { Footer } from "@/components/marketing/footer";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto max-w-3xl flex-1 px-4 py-16 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground">Last updated: 2026-12-20</p>
        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            TaxBD respects your privacy. Guest calculations run entirely in your browser
            and are not stored on our servers unless you sign in and choose to save them.
          </p>
          <p>
            When you create an account, we store your email address, profile preferences,
            and any calculations you explicitly save. Sensitive fields such as your TIN
            and income figures are never written to application logs.
          </p>
          <p>
            Platform analytics visible to administrators are aggregated and anonymized.
            You may request account deletion at any time from your Profile page.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
