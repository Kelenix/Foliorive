import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { DownloadButtons } from "@/components/download-buttons";
import { Notice, PageShell } from "@/components/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { refreshPendingOrder } from "@/lib/orders/access";
import { orderCookieName } from "@/lib/orders/checkout";
import { AutoRefresh } from "./auto-refresh";

export const metadata: Metadata = {
  title: "Ta commande",
  robots: { index: false, follow: false },
};

export default function OrderPage({ params }: PageProps<"/commande/[id]">) {
  return (
    <PageShell>
      <Suspense
        fallback={
          <Notice title="Un instant…">
            <p>On vérifie ta commande.</p>
          </Notice>
        }
      >
        <OrderStatus params={params} />
      </Suspense>
    </PageShell>
  );
}

async function OrderStatus({ params }: Pick<PageProps<"/commande/[id]">, "params">) {
  const { id } = await params;
  const cookieStore = await cookies();
  const user = await getCurrentUser();
  const order = await refreshPendingOrder(id, {
    cookieSecret: cookieStore.get(orderCookieName(id))?.value,
    userId: user?.id,
  });

  // Aucune information sur la commande pour qui n'a ni le cookie d'achat ni le bon compte.
  if (!order) {
    return (
      <Notice
        title="Ta commande t'attend dans ta boîte mail."
        tone="alerte"
        action={
          <Link href="/bibliotheque" className={buttonVariants({ variant: "outline" })}>
            Ma bibliothèque
          </Link>
        }
      >
        <p>
          Pour protéger tes achats, cette page ne s&apos;affiche que dans le navigateur qui a servi à
          payer. Utilise le lien reçu par e-mail pour télécharger ton ebook.
        </p>
      </Notice>
    );
  }

  switch (order.status) {
    case "paid":
      return (
        <Notice
          title="Merci, ton ebook est à toi."
          tone="succes"
          action={<DownloadButtons formats={order.formats} query={{ commande: order.id }} />}
        >
          <p className="font-heading text-xl text-encre">{order.ebookTitle}</p>
          <p>
            {formatPrice(order.amountCents, order.currency)} payés.
            {order.customerEmail ? ` Ton lien de téléchargement part aussi par e-mail à ${order.customerEmail}.` : ""}
          </p>
        </Notice>
      );
    case "pending":
      return (
        <Notice title="Paiement en cours de confirmation." tone="attente" action={<AutoRefresh />}>
          <p className="font-heading text-xl text-encre">{order.ebookTitle}</p>
          <p>
            Ta banque confirme le paiement. Dès que c&apos;est fait, ton ebook apparaît ici et ton lien
            part par e-mail. Tu peux fermer cette page sans risque.
          </p>
        </Notice>
      );
    case "refunded":
      return (
        <Notice title="Cette commande a été remboursée." tone="alerte">
          <p>Le téléchargement n&apos;est plus disponible pour cette commande.</p>
        </Notice>
      );
    default:
      return (
        <Notice
          title="Le paiement n'a pas abouti."
          tone="alerte"
          action={
            <Link href="/" className={buttonVariants()}>
              Revenir aux ebooks
            </Link>
          }
        >
          <p>Aucun montant n&apos;a été encaissé pour cette commande. Tu peux réessayer quand tu veux.</p>
        </Notice>
      );
  }
}
