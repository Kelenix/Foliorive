import { Badge } from "@/components/ui/badge";

/** Rôles d'un compte, dits en toutes lettres. */
export function UserBadges({ user }: { user: { isAdmin: boolean; seller: unknown; banned: boolean } }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {user.isAdmin ? <Badge>Administrateur</Badge> : null}
      {user.seller ? <Badge variant="secondary">Vendeur</Badge> : null}
      {!user.isAdmin && !user.seller ? <Badge variant="outline">Lecteur</Badge> : null}
      {user.banned ? <Badge variant="destructive">Bloqué</Badge> : null}
    </span>
  );
}
