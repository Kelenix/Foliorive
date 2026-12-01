import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DownloadButtons } from "@/components/download-buttons";
import { Notice, PageShell } from "@/components/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { getOrderByDownloadToken } from "@/lib/orders/access";

export const metadata: Metadata = {
  title: "Télécharger mon ebook",
  robots: { index: false, follow: false },
};

export default function DownloadPage({ params }: PageProps<"/telechargement/[token]">) {
  return (
    <PageShell>
      <Suspense fallback={<Notice title="Un instant…" />}>
        <Download params={params} />
      </Suspense>
    </PageShell>
  );
}

async function Download({ params }: Pick<PageProps<"/telechargement/[token]">, "params">) {
  const { token } = await params;
  const order = await getOrderByDownloadToken(token);

  if (!order || order.status !== "paid") {
    return (
      <Notice
        title="Ce lien ne fonctionne plus."
        tone="alerte"
        action={
          <Link href="/bibliotheque" className={buttonVariants({ variant: "outline" })}>
            Ma bibliothèque
          </Link>
        }
      >
        <p>
          Il a peut-être été remplacé par un lien plus récent : regarde ton dernier e-mail Foliorive.
          Tu peux aussi retrouver tes achats en te connectant avec Google.
        </p>
      </Notice>
    );
  }

  return (
    <Notice
      title={order.ebookTitle}
      tone="succes"
      action={<DownloadButtons formats={order.formats} query={{ jeton: token }} />}
    >
      <p>Ton ebook est prêt. Ce lien reste valable : garde l&apos;e-mail pour le retélécharger plus tard.</p>
    </Notice>
  );
}
