import "server-only";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type CurrentUser = {
  id: string;
  email: string | null;
  /** Prénom donné par Google, s'il y en a un (proposé comme nom sous un avis). */
  firstName: string | null;
};

function firstNameFrom(metadata: Record<string, unknown>): string | null {
  const full = [metadata.full_name, metadata.name].find((value) => typeof value === "string" && value.trim());
  return typeof full === "string" ? (full.trim().split(/\s+/)[0] ?? null) : null;
}

export type SellerContext = {
  user: CurrentUser;
  seller: Tables<"sellers">;
};

/** Utilisateur connecté, vérifié auprès du serveur d'authentification (une fois par requête). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // La session se lit à chaque requête, jamais pendant un pré-rendu (elle dépend de l'heure).
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error && error.name !== "AuthSessionMissingError") {
    console.error("[auth] lecture de la session impossible", error.message);
  }
  if (!data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null, firstName: firstNameFrom(data.user.user_metadata ?? {}) };
});

/** Profil vendeur du compte connecté, ou null pour un lecteur ou un visiteur. */
export const getCurrentSeller = cache(async (): Promise<SellerContext | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sellers")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`Profil vendeur illisible : ${error.message}`);
  return data ? { user, seller: data } : null;
});

/** Page où revenir après la connexion Google, gardée le temps de l'aller-retour. */
export const NEXT_PATH_COOKIE = "foliorive_suivant";

export function loginPath(nextPath: string): string {
  return `/connexion?suivant=${encodeURIComponent(nextPath)}`;
}

export async function requireUser(nextPath: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(loginPath(nextPath));
  return user;
}

/** Garde des pages vendeur : visiteur renvoyé vers la connexion, lecteur en 404. */
export async function requireSeller(nextPath = "/admin"): Promise<SellerContext> {
  await requireUser(nextPath);
  const context = await getCurrentSeller();
  if (!context) notFound();
  return context;
}

export type AdminContext = {
  user: CurrentUser;
  seller: Tables<"sellers"> | null;
  isPlatformAdmin: boolean;
};

/** Compte autorisé dans l'administration : vendeur, administrateur de la plateforme, ou les deux. */
export const getAdminContext = cache(async (): Promise<AdminContext | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const [seller, admin] = await Promise.all([
    getCurrentSeller(),
    supabase.from("platform_admins").select("user_id").eq("user_id", user.id).maybeSingle(),
  ]);
  if (admin.error) throw new Error(`Rôle administrateur illisible : ${admin.error.message}`);
  if (!seller && !admin.data) return null;
  return { user, seller: seller?.seller ?? null, isPlatformAdmin: Boolean(admin.data) };
});

export async function requireAdminArea(nextPath = "/admin"): Promise<AdminContext> {
  await requireUser(nextPath);
  const context = await getAdminContext();
  if (!context) notFound();
  return context;
}

/** Pages réservées à l'administrateur de la plateforme (utilisateurs, état du système). */
export async function requirePlatformAdmin(nextPath = "/admin"): Promise<AdminContext> {
  const context = await requireAdminArea(nextPath);
  if (!context.isPlatformAdmin) notFound();
  return context;
}

/** Périmètre des chiffres : toute la plateforme pour l'administrateur, ses ventes pour un vendeur. */
export function dataScope(context: AdminContext): string | null {
  return context.isPlatformAdmin ? null : (context.seller?.id ?? "aucun");
}
