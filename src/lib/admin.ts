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
};

export type AdminEbook = AdminEbookSummary & {
  authorName: string;
  description: string;
  publishedAt: string | null;
  files: { format: EbookFormat; fileName: string; sizeBytes: number }[];
};

export async function listSellerEbooks(sellerId: string): Promise<AdminEbookSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ebooks")
    .select("id, slug, title, status, price_cents, currency, cover_path, updated_at")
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
  }));
}

export async function getSellerEbook(sellerId: string, ebookId: string): Promise<AdminEbook | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ebooks")
    .select(
      "id, slug, title, author_name, description, status, price_cents, currency, cover_path, updated_at, published_at, ebook_files(format, file_name, size_bytes)",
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
    status: data.status,
    priceCents: data.price_cents,
    currency: data.currency,
    coverUrl: publicMediaUrl(data.cover_path),
    updatedAt: data.updated_at,
    publishedAt: data.published_at,
    files: data.ebook_files.map((file) => ({
      format: file.format,
      fileName: file.file_name,
      sizeBytes: file.size_bytes,
    })),
  };
}

export type Sale = {
  id: string;
  createdAt: string;
  paidAt: string | null;
  ebookTitle: string;
  amountCents: number;
  currency: string;
  customerEmail: string | null;
  status: Enums<"order_status">;
  deliveryStatus: Enums<"delivery_status">;
};

export const SALES_PAGE_SIZE = 25;

/** Ventes du vendeur, de la plus récente à la plus ancienne. Les paiements abandonnés sont masqués. */
export async function listSales(
  sellerId: string,
  page: number,
): Promise<{ sales: Sale[]; total: number }> {
  const supabase = await createClient();
  const from = (page - 1) * SALES_PAGE_SIZE;
  const { data, error, count } = await supabase
    .from("orders")
    .select(
      "id, created_at, paid_at, ebook_title, amount_cents, currency, customer_email, status, delivery_status",
      { count: "exact" },
    )
    .eq("seller_id", sellerId)
    .neq("status", "expired")
    .order("created_at", { ascending: false })
    .range(from, from + SALES_PAGE_SIZE - 1);
  if (error) throw new Error(`Ventes illisibles : ${error.message}`);
  return {
    total: count ?? 0,
    sales: data.map((row) => ({
      id: row.id,
      createdAt: row.created_at,
      paidAt: row.paid_at,
      ebookTitle: row.ebook_title,
      amountCents: row.amount_cents,
      currency: row.currency,
      customerEmail: row.customer_email,
      status: row.status,
      deliveryStatus: row.delivery_status,
    })),
  };
}
