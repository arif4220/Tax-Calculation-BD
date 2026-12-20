import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Logo href="/" />
          <nav className="hidden md:flex items-center gap-6 text-[14px] text-text-secondary">
            <Link href="/calculator" className="hover:text-foreground transition-colors duration-150">
              Calculator
            </Link>
            <Link href="/#slabs" className="hover:text-foreground transition-colors duration-150">
              Tax slabs
            </Link>
            <Link href="/#how-it-works" className="hover:text-foreground transition-colors duration-150">
              Method
            </Link>
            <Link href="/#faq" className="hover:text-foreground transition-colors duration-150">
              Questions
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/login"
            className="hidden sm:inline-block px-2 py-1 text-[14px] text-text-secondary hover:text-foreground transition-colors duration-150"
          >
            Log in
          </Link>
          <Button size="sm" asChild>
            <Link href="/register">Create account</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
