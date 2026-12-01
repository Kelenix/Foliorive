import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isUserRoleFilter, listPlatformUsers, USER_ROLE_FILTERS } from "@/lib/admin-users";
import { requirePlatformAdmin } from "@/lib/auth";
import { formatPrice, formatRelative, formatShortDate } from "@/lib/format";
import { AdminSkeleton } from "../_components/admin-skeleton";
import { PageHeader, Panel } from "../_components/dashboard";
import { UserBadges } from "../_components/user-badges";

export const metadata: Metadata = { title: "Utilisateurs" };

export default function UsersPage({ searchParams }: PageProps<"/admin/utilisateurs">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Users searchParams={searchParams} />
    </Suspense>
  );
}

async function Users({ searchParams }: Pick<PageProps<"/admin/utilisateurs">, "searchParams">) {
  const context = await requirePlatformAdmin("/admin/utilisateurs");
  const { q, role: roleParam } = await searchParams;
  const search = typeof q === "string" ? q : "";
  const role = isUserRoleFilter(roleParam) ? roleParam : "tous";
  const users = await listPlatformUsers(search, role);
  const now = new Date();

  return (
    <>
      <PageHeader title="Utilisateurs" description="Recherche par e-mail ou par nom, puis ouvre un compte pour voir ses achats et agir dessus." />

      <form role="search" className="mb-6 flex flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1 space-y-2">
          <Label htmlFor="q">Rechercher</Label>
          <Input id="q" name="q" type="search" defaultValue={search} placeholder="E-mail ou nom" className="h-11 bg-card" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="role">Rôle</Label>
          <select id="role" name="role" defaultValue={role} className="h-11 rounded-lg border border-input bg-card px-3 text-base">
            {USER_ROLE_FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" size="lg" className="h-11">
          Filtrer
        </Button>
      </form>

      <Panel title={`${users.length} compte${users.length > 1 ? "s" : ""}`}>
        {users.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">Aucun compte ne correspond.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
            <table className="w-full min-w-[56rem] text-left text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b border-encre/10">
                  <th scope="col" className="pb-3 pr-4 font-medium">Compte</th>
                  <th scope="col" className="pb-3 pr-4 font-medium">Rôle</th>
                  <th scope="col" className="pb-3 pr-4 text-right font-medium">Achats</th>
                  <th scope="col" className="pb-3 pr-4 text-right font-medium">Dépensé</th>
                  <th scope="col" className="pb-3 pr-4 font-medium">Pays</th>
                  <th scope="col" className="pb-3 pr-4 font-medium">Inscription</th>
                  <th scope="col" className="pb-3 font-medium">Activité</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-encre/10">
                {users.map((user) => (
                  <tr key={user.id} className="align-middle">
                    <td className="py-3.5 pr-4">
                      <Link href={`/admin/utilisateurs/${user.id}`} className="font-semibold text-vert underline-offset-4 hover:underline">
                        {user.name ?? user.email}
                      </Link>
                      {user.id === context.user.id ? <span className="ml-1.5 text-muted-foreground">(toi)</span> : null}
                      {user.name ? <span className="block break-all text-muted-foreground">{user.email}</span> : null}
                    </td>
                    <td className="py-3.5 pr-4">
                      <UserBadges user={user} />
                    </td>
                    <td className="py-3.5 pr-4 text-right tabular-nums">{user.purchases}</td>
                    <td className="py-3.5 pr-4 text-right tabular-nums">{formatPrice(user.spentCents, "eur")}</td>
                    <td className="py-3.5 pr-4">{user.country ?? <span className="text-muted-foreground">Inconnu</span>}</td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">{formatShortDate(user.createdAt)}</td>
                    <td className="py-3.5 whitespace-nowrap">
                      {user.lastSignInAt ? formatRelative(user.lastSignInAt, now) : <span className="text-muted-foreground">Jamais connecté</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
