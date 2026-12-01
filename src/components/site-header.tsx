import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function SiteHeader() {
  return (
    <header className="border-b border-border/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Foliorive, accueil" className="rounded-md">
          <Logo />
        </Link>
        <nav aria-label="Navigation principale">
          <Link
            href="/bibliotheque"
            className="rounded-md px-2 py-2 text-sm font-medium text-encre underline-offset-4 hover:underline"
          >
            Ma bibliothèque
          </Link>
        </nav>
      </div>
    </header>
  );
}
