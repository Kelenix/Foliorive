import { LibraryBig, LogIn, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { getAdminContext, getCurrentUser } from "@/lib/auth";

const pill =
  "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-encre/15 bg-papier px-3 py-2 sm:px-4 text-sm font-semibold text-encre hover:border-vert hover:text-vert";

/** Liens du compte : lus à chaque requête, dans un bloc à part pour ne pas ralentir la page. */
async function AccountLinks() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link href="/connexion" className={pill}>
        <LogIn className="size-4" aria-hidden="true" />
        Se connecter
      </Link>
    );
  }
  const admin = await getAdminContext();
  return (
    <>
      {admin ? (
        <Link href="/admin" className="inline-flex items-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium text-encre hover:text-vert">
          <ShieldCheck className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Administration</span>
          <span className="sr-only sm:hidden">Administration</span>
        </Link>
      ) : null}
      <Link href="/bibliotheque" className={pill}>
        <LibraryBig className="size-4" aria-hidden="true" />
        Ma bibliothèque
      </Link>
    </>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-encre/10 bg-ivoire/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Foliorive, accueil" className="rounded-md">
          <Logo />
        </Link>
        <nav aria-label="Navigation principale" className="flex items-center gap-1 sm:gap-3">
          <Link href="/#catalogue" className="hidden rounded-md px-3 py-2 text-sm font-medium text-encre hover:text-vert sm:inline-flex">
            Les ebooks
          </Link>
          <Suspense fallback={<span className="h-9 w-36 rounded-full bg-muted/60" aria-hidden="true" />}>
            <AccountLinks />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
