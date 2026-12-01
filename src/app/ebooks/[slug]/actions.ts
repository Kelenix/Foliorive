"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { getCurrentUser } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/catalog";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

/*
 * Avis des lecteurs. Le serveur vérifie la session et l'ebook ; l'écriture se fait avec la
 * session du lecteur, et la RLS refuse en base l'avis de quelqu'un qui n'a pas acheté.
 */

export type ReviewActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<"rating" | "authorName" | "body", string>>;
};

const RLS_VIOLATION = "42501";

const reviewSchema = z.object({
  ebookId: z.uuid(),
  rating: z.coerce.number({ error: "Choisis une note." }).int().min(1, "Choisis une note.").max(5, "Choisis une note."),
  authorName: z.string().trim().min(1, "Indique ton prénom ou un pseudo.").max(40, "40 caractères au plus."),
  body: z.string().trim().max(2000, "2000 caractères au plus."),
});

async function publishedEbook(id: string) {
  const { data, error } = await createPublicClient()
    .from("ebooks")
    .select("id, title, seller_id")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw new Error(`Ebook illisible : ${error.message}`);
  return data;
}

function reviewsChanged() {
  updateTag(CATALOG_TAG);
  refresh();
}

export async function saveReview(_previous: ReviewActionState, formData: FormData): Promise<ReviewActionState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Connecte-toi pour donner ton avis." };

  const parsed = reviewSchema.safeParse({ rating: "", body: "", ...Object.fromEntries(formData) });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Vérifie les champs signalés.",
      fieldErrors: Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])),
    };
  }
  const { ebookId, rating, authorName, body } = parsed.data;
  const ebook = await publishedEbook(ebookId);
  if (!ebook) return { status: "error", message: "Cet ebook n'est plus en vente." };

  const { data: existing, error: readError } = await createAdminClient()
    .from("reviews")
    .select("id")
    .eq("ebook_id", ebook.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (readError) throw new Error(`Avis illisible : ${readError.message}`);

  const supabase = await createClient();
  const fields = { author_name: authorName, rating, body };
  const { error } = existing
    ? await supabase.from("reviews").update(fields).eq("id", existing.id)
    : await supabase.from("reviews").insert({ ...fields, ebook_id: ebook.id, user_id: user.id });
  if (error?.code === RLS_VIOLATION) {
    return { status: "error", message: "Seuls les lecteurs qui ont acheté cet ebook peuvent donner un avis." };
  }
  if (error) throw new Error(`Avis non enregistré : ${error.message}`);

  await logActivity({
    action: existing ? "avis.modifie" : "avis.publie",
    message: `${existing ? "Avis modifié" : "Nouvel avis"} sur « ${ebook.title} » : ${rating}/5 par ${authorName}.`,
    actorUserId: user.id,
    sellerId: ebook.seller_id,
  });
  reviewsChanged();
  return { status: "success", message: existing ? "Ton avis est mis à jour." : "Merci ! Ton avis est publié." };
}

export async function deleteReview(_previous: ReviewActionState, formData: FormData): Promise<ReviewActionState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Connecte-toi pour gérer ton avis." };
  const ebookId = z.uuid().safeParse(formData.get("ebookId"));
  if (!ebookId.success) return { status: "error", message: "Demande invalide." };

  // La RLS limite la suppression à l'avis du lecteur connecté.
  const supabase = await createClient();
  const { error } = await supabase.from("reviews").delete().eq("ebook_id", ebookId.data);
  if (error) throw new Error(`Avis non supprimé : ${error.message}`);

  reviewsChanged();
  return { status: "success", message: "Ton avis est supprimé." };
}
