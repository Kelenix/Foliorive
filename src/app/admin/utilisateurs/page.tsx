import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listPlatformUsers } from "@/lib/admin-stats";
import { requirePlatformAdmin } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { AdminSkeleton } from "../_components/admin-skeleton";
import { Kpi, PageHeader, Panel } from "../_components/dashboard";
import { UserActions } from "../_components/user-actions";

export const metadata: Metadata = { title: "Utilisateurs" };

const PROVIDERS: Record<string, string> = { google: "Google", email: "E-mail" };

export default function UsersPage({ searchParams }: PageProps<"/admin/utilisateurs">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Users searchParams={searchParams} />
    </Suspense>
  );
}

async function Users({ searchParams }: Pick<PageProps<"/admin/utilisateurs">, "searchParams">) {
  const context = await requirePlatformAdmin("/admin/utilisateurs");
  const { q } = await searchParams;
  const search = typeof q === "string" ? q : "";
  const users = await listPlatformUsers(search);

  return (
    <>
      <PageHeader title="Utilisateurs" description="Tous les comptes créés sur Foliorive : lecteurs, vendeurs et administrateurs." />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Kpi label="Comptes" value={String(users.length)} note="Depuis le lancement" />
        <Kpi label="Vendeurs" value={String(users.filter((user) => user.seller).length)} note="Depuis le lancement" />
        <Kpi label="Comptes qui ont acheté" value={String(users.filter((user) => user.purchases > 0).length)} note="Depuis le lancement" />
      </div>

      <Panel className="mt-6">
        <form className="mb-5 flex gap-2" role="search">
          <label htmlFor="q" className="sr-only">
            Chercher par e-mail
          </label>
          <Input id="q" name="q" type="search" defaultValue={search} placeholder="Chercher par e-mail" className="max-w-sm" />
          <Button type="submit" variant="outline">
            <Search className="size-4" aria-hidden="true" />
            Chercher
          </Button>
        </form>

        {users.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">Aucun compte ne correspond.</p>
        ) : (
          <ul className="divide-y divide-encre/10">
            {users.map((user) => {
              const self = user.id === context.user.id;
              const intents = [
                ...(!user.seller ? (["vendeur"] as const) : []),
                ...(!self ? (user.isAdmin ? (["retirer-admin"] as const) : (["admin"] as const)) : []),
                ...(!self ? (user.banned ? (["debloquer"] as const) : (["bloquer"] as const)) : []),
              ];
              return (
                <li key={user.id} className="flex flex-wrap items-start justify-between gap-4 py-5">
                  <div className="min-w-0 space-y-1.5">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      <span className="break-all">{user.email}</span>
                      {self ? <span className="text-sm font-normal text-muted-foreground">(toi)</span> : null}
                    </p>
                    <p className="flex flex-wrap gap-1.5">
                      {user.isAdmin ? <Badge>Administrateur</Badge> : null}
                      {user.seller ? <Badge variant="secondary">Vendeur</Badge> : null}
                      {!user.isAdmin && !user.seller ? <Badge variant="outline">Lecteur</Badge> : null}
                      {user.banned ? <Badge variant="destructive">Bloqué</Badge> : null}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Inscrit le {formatDate(user.createdAt)} avec {PROVIDERS[user.provider] ?? user.provider}.{" "}
                      {user.lastSignInAt ? `Dernière connexion le ${formatDate(user.lastSignInAt)}.` : "Jamais connecté."}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {user.purchases > 0
                        ? `${user.purchases} achat${user.purchases > 1 ? "s" : ""}, ${formatPrice(user.spentCents, "eur")} au total.`
                        : "Aucun achat."}
                      {user.seller ? (
                        <>
                          {" "}
                          Boutique :{" "}
                          <Link href={`/boutique/${user.seller.slug}`} className="font-semibold text-vert underline-offset-4 hover:underline">
                            {user.seller.displayName}
                          </Link>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <UserActions userId={user.id} intents={[...intents]} />
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
