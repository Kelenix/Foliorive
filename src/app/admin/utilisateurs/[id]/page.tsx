import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { z } from "zod";
import { getPlatformUser } from "@/lib/admin-users";
import { requirePlatformAdmin } from "@/lib/auth";
import { formatDate, formatPrice, formatRelative } from "@/lib/format";
import { isTrafficSource, SOURCE_LABELS } from "@/lib/traffic";
import { AdminSkeleton } from "../../_components/admin-skeleton";
import { Panel } from "../../_components/dashboard";
import { DELIVERY_STATUS_LABELS, ORDER_STATUS_LABELS } from "../../_components/labels";
import { UserActions } from "../../_components/user-actions";
import { UserBadges } from "../../_components/user-badges";

export const metadata: Metadata = { title: "Fiche du compte" };

const PROVIDERS: Record<string, string> = { google: "Google", email: "Code par e-mail" };

export default function UserPage({ params }: PageProps<"/admin/utilisateurs/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <UserDetail params={params} />
    </Suspense>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-semibold text-encre">{children}</dd>
    </div>
  );
}

async function UserDetail({ params }: Pick<PageProps<"/admin/utilisateurs/[id]">, "params">) {
  const { id } = await params;
  const context = await requirePlatformAdmin(`/admin/utilisateurs/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const user = await getPlatformUser(id);
  if (!user) notFound();

  const self = user.id === context.user.id;
  const now = new Date();
  const roleIntents = [
    ...(!user.seller ? (["vendeur"] as const) : []),
    ...(!self ? (user.isAdmin ? (["retirer-admin"] as const) : (["admin"] as const)) : []),
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link href="/admin/utilisateurs" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-vert">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Tous les comptes
        </Link>
        <h1 className="break-words text-3xl sm:text-4xl">{user.name ?? user.email}</h1>
        {user.name ? <p className="break-all text-muted-foreground">{user.email}</p> : null}
        <UserBadges user={user} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Profil">
            <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-3">
              <Field label="Inscription">{formatDate(user.createdAt)}</Field>
              <Field label="Dernière connexion">
                {user.lastSignInAt ? `${formatDate(user.lastSignInAt)} (${formatRelative(user.lastSignInAt, now)})` : "Jamais connecté"}
              </Field>
              <Field label="Connexion par">{PROVIDERS[user.provider] ?? user.provider}</Field>
              <Field label="E-mail confirmé">{user.emailConfirmedAt ? formatDate(user.emailConfirmedAt) : "Non"}</Field>
              <Field label="Pays">{user.country ?? "Inconnu"}</Field>
              <Field label="Achats payés">
                {user.purchases} pour {formatPrice(user.spentCents, "eur")}
              </Field>
            </dl>
          </Panel>

          <Panel title="Achats" description="Les plus récents d'abord, y compris ceux faits sans compte avec la même adresse e-mail.">
            {user.orders.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">Aucun achat.</p>
            ) : (
              <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
                <table className="w-full min-w-[40rem] text-left text-sm">
                  <thead className="text-muted-foreground">
                    <tr className="border-b border-encre/10">
                      <th scope="col" className="pb-3 pr-4 font-medium">Date</th>
                      <th scope="col" className="pb-3 pr-4 font-medium">Ebook</th>
                      <th scope="col" className="pb-3 pr-4 text-right font-medium">Prix</th>
                      <th scope="col" className="pb-3 pr-4 font-medium">Origine</th>
                      <th scope="col" className="pb-3 pr-4 font-medium">Paiement</th>
                      <th scope="col" className="pb-3 font-medium">Livraison</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-encre/10">
                    {user.orders.map((order) => (
                      <tr key={order.id}>
                        <td className="py-3 pr-4 whitespace-nowrap">{formatDate(order.createdAt)}</td>
                        <td className="py-3 pr-4">
                          {order.ebookSlug ? (
                            <Link href={`/ebooks/${order.ebookSlug}`} className="font-medium text-vert underline-offset-4 hover:underline">
                              {order.ebookTitle}
                            </Link>
                          ) : (
                            order.ebookTitle
                          )}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums">{formatPrice(order.amountCents, order.currency)}</td>
                        <td className="py-3 pr-4">{isTrafficSource(order.source) ? SOURCE_LABELS[order.source] : "Inconnue"}</td>
                        <td className="py-3 pr-4">{ORDER_STATUS_LABELS[order.status]}</td>
                        <td className="py-3">{order.status === "paid" ? DELIVERY_STATUS_LABELS[order.deliveryStatus] : "Sans objet"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {user.seller && user.shop ? (
            <Panel title="Boutique">
              <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-3">
                <Field label="Nom">
                  <Link href={`/boutique/${user.seller.slug}`} className="text-vert underline-offset-4 hover:underline">
                    {user.seller.displayName}
                  </Link>
                </Field>
                <Field label="Ebooks publiés">{user.shop.published}</Field>
                <Field label="Brouillons">{user.shop.drafts}</Field>
                <Field label="Ventes">{user.shop.sales}</Field>
                <Field label="Revenus">{formatPrice(user.shop.revenueCents, "eur")}</Field>
              </dl>
            </Panel>
          ) : null}
        </div>

        <div className="space-y-6">
          <Panel title="Rôles" description="Un vendeur a sa boutique et son espace vendeur ; un administrateur gère toute la plateforme.">
            {roleIntents.length > 0 ? (
              <UserActions userId={user.id} intents={[...roleIntents]} />
            ) : (
              <p className="text-sm text-muted-foreground">Rien à changer ici pour ton propre compte.</p>
            )}
          </Panel>

          <Panel title="Accès au compte" description="Un compte bloqué ne peut plus se connecter. Ses achats et ses données sont gardés.">
            {self ? (
              <p className="text-sm text-muted-foreground">C&apos;est ton compte : tu ne peux pas te bloquer toi-même.</p>
            ) : (
              <UserActions userId={user.id} intents={[user.banned ? "debloquer" : "bloquer"]} />
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
