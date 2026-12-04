import "server-only";
import type { EbookFormat } from "@/lib/format";
import { publicMediaUrl } from "@/lib/storage";
import type { Enums } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

/*
 * Lectures de l'administration, faites avec la session du vendeur : la RLS garantit en base
 * qu'il ne voit que ses ebooks et ses ventes, en plus du filtre explicite sur son identifiant.
 */

export type AdminEbookSummary = {
  id: string;
  slug: string;
  title: string;
  status: Enums<"ebook_status">;
  priceCents: number | null;
  currency: string;
  coverUrl: string | null;
  updatedAt: string;
  salePriceCents: number | null;
  saleStartsAt: string | null;
  saleEndsAt: string | null;
};

export type AdminEbook = AdminEbookSummary & {
  authorName: string;
  description: string;
  learningPoints: string[];
  pageCount: number | null;
  categorySlug: string | null;
  keywords: string[];
  publishedAt: string | null;
  files: { format: EbookFormat; fileName: string; sizeBytes: number }[];
  /** Format de l'extrait gratuit, s'il y en a un. */
  sampleFormat: EbookFormat | null;
};

export async function listSellerEbooks(sellerId: string): Promise<AdminEbookSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ebooks")
    .select("id, slug, title, status, price_cents, sale_price_cents, sale_starts_at, sale_ends_at, currency, cover_path, updated_at")
    .eq("seller_id", sellerId)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`Ebooks illisibles : ${error.message}`);
  return data.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    status: row.status,
    priceCents: row.price_cents,
    currency: row.currency,
    coverUrl: publicMediaUrl(row.cover_path),
    updatedAt: row.updated_at,
    salePriceCents: row.sale_price_cents,
    saleStartsAt: row.sale_starts_at,
    saleEndsAt: row.sale_ends_at,
  }));
}

export async function getSellerEbook(sellerId: string, ebookId: string): Promise<AdminEbook | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ebooks")
    .select(
      "id, slug, title, author_name, description, learning_points, page_count, category_slug, keywords, status, price_cents, sale_price_cents, sale_starts_at, sale_ends_at, currency, cover_path, sample_path, updated_at, published_at, ebook_files(format, file_name, size_bytes)",
    )
    .eq("seller_id", sellerId)
    .eq("id", ebookId)
    .maybeSingle();
  if (error) throw new Error(`Ebook illisible : ${error.message}`);
  if (!data) return null;
  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    authorName: data.author_name,
    description: data.description,
    learningPoints: data.learning_points,
    pageCount: data.page_count,
    categorySlug: data.category_slug,
    keywords: data.keywords,
    status: data.status,
    priceCents: data.price_cents,
    currency: data.currency,
    coverUrl: publicMediaUrl(data.cover_path),
    updatedAt: data.updated_at,
    salePriceCents: data.sale_price_cents,
    saleStartsAt: data.sale_starts_at,
    saleEndsAt: data.sale_ends_at,
    publishedAt: data.published_at,
    files: data.ebook_files.map((file) => ({
      format: file.format,
      fileName: file.file_name,
      sizeBytes: file.size_bytes,
    })),
    sampleFormat: data.sample_path ? (data.sample_path.endsWith(".epub") ? "epub" : "pdf") : null,
  };
}

/** Titre, auteur et description des ebooks du vendeur, pour l'assistant d'écriture. */
export async function listEbookTexts(sellerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ebooks")
    .select("id, title, author_name, description")
    .eq("seller_id", sellerId)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`Ebooks illisibles : ${error.message}`);
  return data.map((row) => ({ id: row.id, title: row.title, authorName: row.author_name, description: row.description }));
}

export type ShortLink = {
  id: string;
  code: string;
  ebookTitle: string | null;
  source: string;
  clicks: number;
  createdAt: string;
};

export async function listShortLinks(sellerId: string): Promise<ShortLink[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("short_links")
    .select("id, code, source, clicks, created_at, ebooks (title)")
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Liens courts illisibles : ${error.message}`);
  return data.map((row) => ({
    id: row.id,
    code: row.code,
    ebookTitle: row.ebooks?.title ?? null,
    source: row.source,
    clicks: row.clicks,
    createdAt: row.created_at,
  }));
}
