import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { type CurrentUser, getCurrentUser } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/catalog";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

/** Raisons pour lesquelles l'administrateur masque un avis. L'auteur voit la raison choisie. */
export const MODERATION_REASONS = {
  propos: "Propos insultants, haineux ou discriminatoires",
  personnel: "Données personnelles (nom complet, adresse, téléphone…)",
  "hors-sujet": "Sans rapport avec l'ebook",
  publicite: "Publicité ou lien vers un autre site",
  interet: "Avis d'une personne liée à l'auteur ou au vendeur",
} as const;

export type ModerationReason = keyof typeof MODERATION_REASONS;

export function isModerationReason(value: unknown): value is ModerationReason {
  return typeof value === "string" && Object.hasOwn(MODERATION_REASONS, value);
}

export type Review = {
  id: string;
  authorName: string;
  rating: number;
  body: string;
  createdAt: string;
  edited: boolean;
};

export type ReviewSummary = {
  count: number;
  average: number;
  /** Nombre d'avis par note, de 5 à 1 étoiles. */
  distribution: { stars: number; count: number }[];
};

/** Un avis compte comme modifié s'il a changé plus d'une minute après sa publication. */
function wasEdited(createdAt: string, updatedAt: string): boolean {
  return new Date(updatedAt).getTime() - new Date(createdAt).getTime() > 60_000;
}

export function summarize(ratings: number[]): ReviewSummary {
  const count = ratings.length;
  const average = count === 0 ? 0 : Math.round((ratings.reduce((sum, value) => sum + value, 0) / count) * 10) / 10;
  return {
    count,
    average,
    distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: ratings.filter((value) => value === stars).length })),
  };
}

/** Avis publiés d'un ebook, du plus récent au plus ancien (jusqu'à 1000). */
export async function getEbookReviews(ebookId: string): Promise<{ reviews: Review[]; summary: ReviewSummary }> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const { data, error } = await createPublicClient()
    .from("reviews")
    .select("id, author_name, rating, body, created_at, updated_at")
    .eq("ebook_id", ebookId)
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw new Error(`Avis illisibles : ${error.message}`);

  return {
    reviews: data.map((row) => ({
      id: row.id,
      authorName: row.author_name,
      rating: row.rating,
      body: row.body,
      createdAt: row.created_at,
      edited: wasEdited(row.created_at, row.updated_at),
    })),
    summary: summarize(data.map((row) => row.rating)),
  };
}

export type OwnReview = {
  authorName: string;
  rating: number;
  body: string;
  hiddenReason: ModerationReason | null;
};

export type ReviewerState =
  | { kind: "visiteur" }
  | { kind: "non-acheteur"; user: CurrentUser }
  | { kind: "acheteur"; user: CurrentUser; review: OwnReview | null };

/**
 * Ce que le lecteur connecté peut faire avec les avis d'un ebook. Ses achats faits sans compte
 * avec la même adresse confirmée sont d'abord rattachés, comme dans « Ma bibliothèque ».
 */
export async function getReviewerState(ebookId: string): Promise<ReviewerState> {
  const user = await getCurrentUser();
  if (!user) return { kind: "visiteur" };

  const supabase = await createClient();
  const { error: claimError } = await supabase.rpc("claim_guest_orders");
  if (claimError) throw new Error(`Rattachement des achats impossible : ${claimError.message}`);
  const { data: bought, error } = await supabase.rpc("has_paid_for", { p_ebook_id: ebookId });
  if (error) throw new Error(`Vérification de l'achat impossible : ${error.message}`);
  if (!bought) return { kind: "non-acheteur", user };

  // La session vient d'être vérifiée : on lit son avis avec la clé secrète, sans exposer
  // le compte des autres auteurs d'avis.
  const { data: own, error: ownError } = await createAdminClient()
    .from("reviews")
    .select("author_name, rating, body, moderation_reason")
    .eq("ebook_id", ebookId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (ownError) throw new Error(`Avis illisible : ${ownError.message}`);

  return {
    kind: "acheteur",
    user,
    review: own
      ? {
          authorName: own.author_name,
          rating: own.rating,
          body: own.body,
          hiddenReason: isModerationReason(own.moderation_reason) ? own.moderation_reason : null,
        }
      : null,
  };
}

export const REVIEW_FILTERS = {
  tous: "Tous",
  affiches: "Affichés",
  masques: "Masqués",
} as const;

export type ReviewFilter = keyof typeof REVIEW_FILTERS;

export type AdminReview = Review & {
  userId: string;
  status: "published" | "hidden";
  hiddenReason: ModerationReason | null;
  ebook: { title: string; slug: string };
};

/** Avis pour l'administration : tous pour l'administrateur, ceux de ses ebooks pour un vendeur. */
export async function listReviews(sellerScope: string | null, filter: ReviewFilter): Promise<AdminReview[]> {
  let query = createAdminClient()
    .from("reviews")
    .select("id, user_id, author_name, rating, body, status, moderation_reason, created_at, updated_at, ebooks!inner(title, slug, seller_id)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (sellerScope) query = query.eq("ebooks.seller_id", sellerScope);
  if (filter !== "tous") query = query.eq("status", filter === "affiches" ? "published" : "hidden");

  const { data, error } = await query;
  if (error) throw new Error(`Avis illisibles : ${error.message}`);
  return data.map((row) => ({
    id: row.id,
    userId: row.user_id,
    authorName: row.author_name,
    rating: row.rating,
    body: row.body,
    createdAt: row.created_at,
    edited: wasEdited(row.created_at, row.updated_at),
    status: row.status === "hidden" ? "hidden" : "published",
    hiddenReason: isModerationReason(row.moderation_reason) ? row.moderation_reason : null,
    ebook: { title: row.ebooks.title, slug: row.ebooks.slug },
  }));
}
