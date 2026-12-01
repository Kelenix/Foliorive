import Link from "next/link";
import { Notice, PageShell } from "@/components/page-shell";
import { PublicChrome } from "@/components/public-chrome";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PublicChrome>
    <PageShell>
      <Notice
        title="Cette page n'existe pas, ou plus."
        action={
          <Link href="/" className={buttonVariants()}>
            Voir les ebooks
          </Link>
        }
      >
        <p>Le lien est peut-être incomplet. Les ebooks disponibles sont sur l&apos;accueil.</p>
      </Notice>
    </PageShell>
    </PublicChrome>
  );
}
