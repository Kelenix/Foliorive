import { LibraryBig } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-encre/10 bg-ivoire/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Foliorive, accueil" className="rounded-md">
          <Logo />
        </Link>
        <nav aria-label="Navigation principale" className="flex items-center gap-1 sm:gap-3">
          <Link href="/#catalogue" className="hidden rounded-md px-3 py-2 text-sm font-medium text-encre hover:text-vert sm:inline-flex">
            Les ebooks
          </Link>
          <Link
            href="/bibliotheque"
            className="inline-flex items-center gap-2 rounded-full border border-encre/15 bg-papier px-4 py-2 text-sm font-semibold text-encre hover:border-vert hover:text-vert"
          >
            <LibraryBig className="size-4" aria-hidden="true" />
            Ma bibliothèque
          </Link>
        </nav>
      </div>
    </header>
  );
}
