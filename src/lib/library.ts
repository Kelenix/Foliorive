import "server-only";
import type { EbookFormat } from "@/lib/format";
import { publicMediaUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export type LibraryItem = {
  orderId: string;
  /** Adresse de la fiche, si l'ebook est toujours en vente (pour donner son avis). */
  slug: string | null;
  title: string;
  authorName: string;
  coverUrl: string | null;
  formats: EbookFormat[];
  paidAt: string | null;
};

/**
 * Ebooks payés du lecteur connecté. Les achats invités faits avec son adresse Google
 * confirmée sont d'abord rattachés à son compte (vérification en base, côté serveur).
 */
export async function getLibrary(userId: string): Promise<LibraryItem[]> {
  const supabase = await createClient();

  const { error: claimError } = await supabase.rpc("claim_guest_orders");
  if (claimError) throw new Error(`Rattachement des achats impossible : ${claimError.message}`);

  const { data, error } = await supabase
    .from("orders")
    .select("id, ebook_title, paid_at, ebooks(slug, status, title, author_name, cover_path, ebook_files(format))")
    .eq("user_id", userId)
    .eq("status", "paid")
    .order("paid_at", { ascending: false });
  if (error) throw new Error(`Bibliothèque illisible : ${error.message}`);

  return data.map((order) => ({
    orderId: order.id,
    slug: order.ebooks?.status === "published" ? order.ebooks.slug : null,
    title: order.ebooks?.title || order.ebook_title,
    authorName: order.ebooks?.author_name ?? "",
    coverUrl: publicMediaUrl(order.ebooks?.cover_path ?? null),
    formats: order.ebooks?.ebook_files.map((file) => file.format) ?? [],
    paidAt: order.paid_at,
  }));
}
