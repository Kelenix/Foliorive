"use server";

import { randomUUID } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSellerEbook } from "@/lib/admin";
import { getCurrentSeller, loginPath } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/catalog";
import { appEnv } from "@/lib/env";
import { parsePriceToCents } from "@/lib/format";
import { resendDelivery } from "@/lib/orders/fulfillment";
import { SLUG_PATTERN, slugify } from "@/lib/slug";
import { UPLOAD_RULES, type UploadKind } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/*
 * Actions de l'espace vendeur. Chacune vérifie elle-même le compte vendeur côté serveur, puis
 * écrit avec la session du vendeur : la RLS refuse en base toute écriture sur un bien d'autrui.
 */

export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
};

const DENIED: ActionState = { status: "error", message: "Action réservée au compte vendeur." };
const UNIQUE_VIOLATION = "23505";

function catalogChanged() {
  updateTag(CATALOG_TAG);
  refresh();
}

async function uniqueEbookSlug(base: string): Promise<string> {
  const root = base || "ebook";
  const { data, error } = await createAdminClient()
    .from("ebooks")
    .select("slug")
    .like("slug", `${root}%`);
  if (error) throw new Error(`Vérification de l'adresse impossible : ${error.message}`);
  const taken = new Set(data.map((row) => row.slug));
  let candidate = root;
  for (let suffix = 2; taken.has(candidate); suffix += 1) candidate = `${root}-${suffix}`;
  return candidate;
}

// Ebooks ---------------------------------------------------------------------------------------

export async function createEbook(formData: FormData) {
  const context = await getCurrentSeller();
  if (!context) redirect(loginPath("/admin"));

  const title = String(formData.get("title") ?? "").trim().slice(0, 160) || "Nouvel ebook";
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ebooks")
    .insert({
      seller_id: context.seller.id,
      slug: await uniqueEbookSlug(slugify(title)),
      title,
      author_name: context.seller.display_name,
      currency: appEnv().STORE_CURRENCY,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Brouillon non créé : ${error.message}`);
  redirect(`/admin/ebooks/${data.id}`);
}

const ebookSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1, "Le titre est obligatoire.").max(160, "160 caractères au plus."),
  authorName: z.string().trim().max(120, "120 caractères au plus."),
  description: z.string().trim().max(5000, "5000 caractères au plus."),
  price: z.string().trim(),
  slug: z.string().trim().optional(),
});

export async function updateEbook(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getCurrentSeller();
  if (!context) return DENIED;

  const parsed = ebookSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      message: "Vérifie les champs signalés.",
      fieldErrors: Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])),
    };
  }
  const input = parsed.data;
  const ebook = await getSellerEbook(context.seller.id, input.id);
  if (!ebook) return { status: "error", message: "Ebook introuvable." };

  const fieldErrors: Record<string, string> = {};
  const priceCents = input.price === "" ? null : parsePriceToCents(input.price);
  if (input.price !== "" && (priceCents === null || priceCents < 50 || priceCents > 100000)) {
    fieldErrors.price = "Indique un prix entre 0,50 et 1000, par exemple 9,90.";
  }
  if (ebook.status === "published" && priceCents === null) fieldErrors.price = "Un ebook publié doit avoir un prix.";
  if (ebook.status === "published" && !input.authorName) fieldErrors.authorName = "Un ebook publié doit avoir un auteur.";

  const slugLocked = ebook.publishedAt !== null;
  const slug = slugLocked ? ebook.slug : input.slug || ebook.slug;
  if (!slugLocked && (!SLUG_PATTERN.test(slug) || slug.length < 2 || slug.length > 80)) {
    fieldErrors.slug = "Lettres minuscules, chiffres et tirets uniquement, par exemple mon-ebook.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Vérifie les champs signalés.", fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("ebooks")
    .update({
      title: input.title,
      author_name: input.authorName,
      description: input.description,
      price_cents: priceCents,
      slug,
    })
    .eq("id", ebook.id)
    .eq("seller_id", context.seller.id);
  if (error?.code === UNIQUE_VIOLATION) {
    return { status: "error", message: "Vérifie les champs signalés.", fieldErrors: { slug: "Cette adresse est déjà prise." } };
  }
  if (error) throw new Error(`Ebook non enregistré : ${error.message}`);

  catalogChanged();
  return { status: "success", message: "Modifications enregistrées." };
}

export async function setEbookStatus(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getCurrentSeller();
  if (!context) return DENIED;

  const parsed = z
    .object({ id: z.uuid(), status: z.enum(["published", "unpublished"]) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Demande invalide." };

  const ebook = await getSellerEbook(context.seller.id, parsed.data.id);
  if (!ebook) return { status: "error", message: "Ebook introuvable." };

  if (parsed.data.status === "published") {
    const missing = [
      !ebook.title && "un titre",
      !ebook.authorName && "le nom de l'auteur",
      ebook.priceCents === null && "un prix",
      !ebook.coverUrl && "une couverture",
      ebook.files.length === 0 && "un fichier PDF ou EPUB",
    ].filter(Boolean);
    if (missing.length > 0) {
      return { status: "error", message: `Pour publier, il manque : ${missing.join(", ")}.` };
    }
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("ebooks")
    .update({ status: parsed.data.status })
    .eq("id", ebook.id)
    .eq("seller_id", context.seller.id);
  if (error) throw new Error(`Statut non modifié : ${error.message}`);

  catalogChanged();
  return parsed.data.status === "published"
    ? { status: "success", message: "Ebook publié. Son lien est prêt à partager." }
    : { status: "success", message: "Ebook dépublié. Ceux qui l'ont acheté gardent leur accès." };
}

// Fichiers -------------------------------------------------------------------------------------

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "application/epub+zip": "epub",
};

function uploadPrefix(kind: UploadKind, sellerId: string, ebookId: string | null): string {
  if (kind === "avatar") return `avatars/${sellerId}`;
  if (kind === "cover") return `covers/${sellerId}/${ebookId}`;
  return `${sellerId}/${ebookId}`;
}

const uploadRequestSchema = z.object({
  kind: z.enum(["cover", "avatar", "pdf", "epub"]),
  ebookId: z.uuid().nullable(),
  size: z.number().int().positive(),
  type: z.string(),
});

export type UploadTicket =
  | { ok: true; bucket: string; path: string; token: string }
  | { ok: false; message: string };

/** Délivre une adresse d'envoi signée, après contrôle du compte, du type et de la taille. */
export async function requestUpload(input: z.infer<typeof uploadRequestSchema>): Promise<UploadTicket> {
  const context = await getCurrentSeller();
  if (!context) return { ok: false, message: DENIED.message! };
  const parsed = uploadRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Demande d'envoi invalide." };
  const { kind, ebookId, size, type } = parsed.data;

  const rules = UPLOAD_RULES[kind];
  if (!(rules.types as readonly string[]).includes(type)) {
    return { ok: false, message: "Ce format de fichier n'est pas accepté ici." };
  }
  if (size > rules.maxBytes) {
    return { ok: false, message: `Fichier trop lourd : ${rules.maxBytes / 1024 / 1024} Mo au maximum.` };
  }
  if (kind !== "avatar" && (!ebookId || !(await getSellerEbook(context.seller.id, ebookId)))) {
    return { ok: false, message: "Ebook introuvable." };
  }

  const prefix = uploadPrefix(kind, context.seller.id, ebookId);
  const fileKey = kind === "pdf" || kind === "epub" ? `${kind}-${randomUUID()}` : randomUUID();
  const path = `${prefix}/${fileKey}.${EXTENSIONS[type]}`;
  const { data, error } = await createAdminClient().storage.from(rules.bucket).createSignedUploadUrl(path);
  if (error) throw new Error(`Adresse d'envoi impossible : ${error.message}`);
  return { ok: true, bucket: rules.bucket, path: data.path, token: data.token };
}

const attachSchema = z.object({
  kind: z.enum(["cover", "avatar", "pdf", "epub"]),
  ebookId: z.uuid().nullable(),
  path: z.string().regex(/^[a-z0-9/-]+\.(jpg|png|webp|pdf|epub)$/),
});

export type AttachResult = { ok: boolean; message: string };

/** Enregistre un fichier envoyé, après avoir relu sa taille et son type dans le stockage. */
export async function attachUpload(input: z.infer<typeof attachSchema>): Promise<AttachResult> {
  const context = await getCurrentSeller();
  if (!context) return { ok: false, message: DENIED.message! };
  const parsed = attachSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Fichier invalide." };
  const { kind, ebookId, path } = parsed.data;
  const sellerId = context.seller.id;

  if (kind !== "avatar" && !ebookId) return { ok: false, message: "Ebook introuvable." };
  if (!path.startsWith(`${uploadPrefix(kind, sellerId, ebookId)}/`)) {
    return { ok: false, message: "Fichier invalide." };
  }
  const ebook = kind === "avatar" || !ebookId ? null : await getSellerEbook(sellerId, ebookId);
  if (kind !== "avatar" && !ebook) return { ok: false, message: "Ebook introuvable." };

  const rules = UPLOAD_RULES[kind];
  const admin = createAdminClient();
  const { data: stored, error: infoError } = await admin.storage.from(rules.bucket).info(path);
  if (infoError || !stored) return { ok: false, message: "Le fichier n'a pas été reçu. Réessaie." };
  const size = stored.size ?? 0;
  const contentType = stored.contentType ?? "";
  if (size === 0 || size > rules.maxBytes || !(rules.types as readonly string[]).includes(contentType)) {
    await admin.storage.from(rules.bucket).remove([path]);
    return { ok: false, message: "Ce fichier n'est pas accepté (type ou taille)." };
  }

  const supabase = await createClient();
  let previousPath: string | null = null;

  if (kind === "avatar") {
    previousPath = context.seller.avatar_path;
    await supabase.from("sellers").update({ avatar_path: path }).eq("id", sellerId).throwOnError();
  } else if (kind === "cover") {
    const { data: current } = await supabase.from("ebooks").select("cover_path").eq("id", ebook!.id).single().throwOnError();
    previousPath = current.cover_path;
    await supabase.from("ebooks").update({ cover_path: path }).eq("id", ebook!.id).throwOnError();
  } else {
    const fileName = `${ebook!.slug}.${kind}`;
    const { data: existing } = await supabase
      .from("ebook_files")
      .select("id, storage_path")
      .eq("ebook_id", ebook!.id)
      .eq("format", kind)
      .maybeSingle()
      .throwOnError();
    if (existing) {
      previousPath = existing.storage_path;
      await supabase
        .from("ebook_files")
        .update({ storage_path: path, file_name: fileName, size_bytes: size })
        .eq("id", existing.id)
        .throwOnError();
    } else {
      await supabase
        .from("ebook_files")
        .insert({ ebook_id: ebook!.id, format: kind, storage_path: path, file_name: fileName, size_bytes: size })
        .throwOnError();
    }
  }

  if (previousPath && previousPath !== path) {
    const { error } = await admin.storage.from(rules.bucket).remove([previousPath]);
    if (error) console.error("[stockage] ancien fichier non supprimé", { previousPath, message: error.message });
  }

  catalogChanged();
  return { ok: true, message: "Fichier enregistré." };
}

// Profil ---------------------------------------------------------------------------------------

const profileSchema = z.object({
  displayName: z.string().trim().min(1, "Ton nom ou ta marque est obligatoire.").max(80, "80 caractères au plus."),
  slug: z
    .string()
    .trim()
    .min(2, "2 caractères au moins.")
    .max(60, "60 caractères au plus.")
    .regex(SLUG_PATTERN, "Lettres minuscules, chiffres et tirets uniquement."),
  bio: z.string().trim().max(1000, "1000 caractères au plus."),
  legalName: z.string().trim().max(160, "160 caractères au plus."),
  legalAddress: z.string().trim().max(300, "300 caractères au plus."),
  legalSiret: z.string().trim().max(40, "40 caractères au plus."),
  contactEmail: z.union([z.literal(""), z.email("Adresse e-mail invalide.")]),
  vatNotice: z.string().trim().max(160, "160 caractères au plus."),
});

export async function updateProfile(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getCurrentSeller();
  if (!context) return DENIED;

  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      message: "Vérifie les champs signalés.",
      fieldErrors: Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])),
    };
  }
  const input = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("sellers")
    .update({
      display_name: input.displayName,
      slug: input.slug,
      bio: input.bio,
      legal_name: input.legalName,
      legal_address: input.legalAddress,
      legal_siret: input.legalSiret,
      contact_email: input.contactEmail,
      vat_notice: input.vatNotice,
    })
    .eq("id", context.seller.id);
  if (error?.code === UNIQUE_VIOLATION) {
    return { status: "error", message: "Vérifie les champs signalés.", fieldErrors: { slug: "Cette adresse est déjà prise." } };
  }
  if (error) throw new Error(`Profil non enregistré : ${error.message}`);

  catalogChanged();
  return { status: "success", message: "Profil enregistré." };
}

// Ventes ---------------------------------------------------------------------------------------

export async function resendOrderLink(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getCurrentSeller();
  if (!context) return DENIED;
  const orderId = z.uuid().safeParse(formData.get("orderId"));
  if (!orderId.success) return { status: "error", message: "Commande invalide." };

  const result = await resendDelivery(orderId.data, context.seller.id);
  refresh();
  return { status: result.ok ? "success" : "error", message: result.message };
}
