"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { getAdminContext } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/catalog";
import { MODERATION_REASONS, type ModerationReason } from "@/lib/reviews";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState } from "../actions";

/*
 * Modération des avis, réservée à l'administrateur de la plateforme. Un vendeur ne peut pas
 * masquer les avis de ses propres ebooks.
 */

const moderationSchema = z.discriminatedUnion("intent", [
  z.object({ reviewId: z.uuid(), intent: z.literal("masquer"), reason: z.enum(Object.keys(MODERATION_REASONS) as [ModerationReason]) }),
  z.object({ reviewId: z.uuid(), intent: z.literal("afficher") }),
]);

/** Masque un avis pour une raison de la liste (son auteur la voit), ou l'affiche à nouveau. */
export async function moderateReview(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getAdminContext();
  if (!context?.isPlatformAdmin) {
    return { status: "error", message: "Action réservée à l'administrateur de la plateforme." };
  }
  const parsed = moderationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Choisis une raison pour masquer cet avis." };
  const input = parsed.data;

  const hide = input.intent === "masquer";
  const { data: review, error } = await createAdminClient()
    .from("reviews")
    .update({ status: hide ? "hidden" : "published", moderation_reason: hide ? input.reason : null })
    .eq("id", input.reviewId)
    .select("author_name, ebooks(title, seller_id)")
    .maybeSingle();
  if (error) throw new Error(`Avis non modifié : ${error.message}`);
  if (!review) return { status: "error", message: "Avis introuvable." };

  const title = review.ebooks?.title ?? "un ebook";
  const message = hide
    ? `Avis de ${review.author_name} sur « ${title} » masqué : ${MODERATION_REASONS[input.reason].toLowerCase()}.`
    : `Avis de ${review.author_name} sur « ${title} » de nouveau affiché.`;
  await logActivity({
    level: hide ? "warning" : "info",
    action: hide ? "avis.masque" : "avis.affiche",
    message,
    actorUserId: context.user.id,
    sellerId: review.ebooks?.seller_id ?? null,
  });
  updateTag(CATALOG_TAG);
  refresh();
  return { status: "success", message: hide ? "Avis masqué. Son auteur voit la raison sur la fiche." : "Avis de nouveau affiché." };
}
