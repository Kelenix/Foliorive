"use server";

import { randomUUID } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { getSellerEbook } from "@/lib/admin";
import { writeEbookCopy, type Writing } from "@/lib/ai/writer";
import { getAdminContext, getCurrentSeller, loginPath } from "@/lib/auth";
import { CATALOG_TAG, getCategories } from "@/lib/catalog";
import { appEnv, siteUrl } from "@/lib/env";
import { parseKeywords, parseLearningPoints, parsePageCount } from "@/lib/ebook-details";
import { formatDayTime, parisLocalToIso, parsePriceToCents } from "@/lib/format";
import { resendDelivery } from "@/lib/orders/fulfillment";
import { SLUG_PATTERN, slugify } from "@/lib/slug";
import { normalizeSocialLink, SOCIAL_LABELS, SOCIAL_NETWORKS, type SocialNetwork } from "@/lib/social";
import { firstPages, SAMPLE_PAGES } from "@/lib/sample";
import { normalizeShortCode, SHORT_LINK_SOURCES, shortCodeProblem, type ShortLinkSource } from "@/lib/short-links";
import { FILES_BUCKET, UPLOAD_RULES, type UploadKind } from "@/lib/storage";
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
  await logActivity({ action: "ebook.cree", message: `Brouillon créé : « ${title} ».`, actorUserId: context.user.id, sellerId: context.seller.id });
  redirect(`/admin/ebooks/${data.id}`);
}

const ebookSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1, "Le titre est obligatoire.").max(160, "160 caractères au plus."),
  authorName: z.string().trim().max(120, "120 caractères au plus."),
  description: z.string().trim().max(5000, "5000 caractères au plus."),
  learningPoints: z.string().default(""),
  pageCount: z.string().default(""),
  categorySlug: z.string().trim().default(""),
  keywords: z.string().default(""),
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
  const learning = parseLearningPoints(input.learningPoints);
  if ("error" in learning) fieldErrors.learningPoints = learning.error;
  const pageCount = parsePageCount(input.pageCount);
  if (pageCount === "invalide") fieldErrors.pageCount = "Indique un nombre entier, par exemple 124, ou laisse vide.";
  const categories = await getCategories();
  const categorySlug = input.categorySlug || null;
  if (categorySlug && !categories.some((category) => category.slug === categorySlug)) fieldErrors.categorySlug = "Choisis une catégorie de la liste.";
  if (ebook.status === "published" && !categorySlug) fieldErrors.categorySlug = "Un ebook publié doit avoir une catégorie.";
  const keywords = parseKeywords(input.keywords);
  if ("error" in keywords) fieldErrors.keywords = keywords.error;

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
      learning_points: "points" in learning ? learning.points : [],
      page_count: pageCount === "invalide" ? null : pageCount,
      category_slug: categorySlug,
      keywords: "keywords" in keywords ? keywords.keywords : [],
      price_cents: priceCents,
      slug,
    })
    .eq("id", ebook.id)
    .eq("seller_id", context.seller.id);
  if (error?.code === UNIQUE_VIOLATION) {
    return { status: "error", message: "Vérifie les champs signalés.", fieldErrors: { slug: "Cette adresse est déjà prise." } };
  }
  if (error) throw new Error(`Ebook non enregistré : ${error.message}`);

  await logActivity({ action: "ebook.modifie", message: `Ebook modifié : « ${input.title} ».`, actorUserId: context.user.id, sellerId: context.seller.id });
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
      !ebook.categorySlug && "une catégorie",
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

  await logActivity({
    action: parsed.data.status === "published" ? "ebook.publie" : "ebook.depublie",
    message: `${parsed.data.status === "published" ? "Ebook publié" : "Ebook dépublié"} : « ${ebook.title} ».`,
    actorUserId: context.user.id,
    sellerId: context.seller.id,
  });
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

/** Fichiers rattachés à la boutique plutôt qu'à un ebook. */
const SELLER_LEVEL = new Set<UploadKind>(["avatar", "banner"]);

function uploadPrefix(kind: UploadKind, sellerId: string, ebookId: string | null): string {
  if (kind === "avatar") return `avatars/${sellerId}`;
  if (kind === "banner") return `banners/${sellerId}`;
  if (kind === "cover") return `covers/${sellerId}/${ebookId}`;
  return `${sellerId}/${ebookId}`;
}

const uploadRequestSchema = z.object({
  kind: z.enum(["cover", "avatar", "banner", "pdf", "epub"]),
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
  if (!SELLER_LEVEL.has(kind) && (!ebookId || !(await getSellerEbook(context.seller.id, ebookId)))) {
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
  kind: z.enum(["cover", "avatar", "banner", "pdf", "epub"]),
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

  if (!SELLER_LEVEL.has(kind) && !ebookId) return { ok: false, message: "Ebook introuvable." };
  if (!path.startsWith(`${uploadPrefix(kind, sellerId, ebookId)}/`)) {
    return { ok: false, message: "Fichier invalide." };
  }
  const ebook = SELLER_LEVEL.has(kind) || !ebookId ? null : await getSellerEbook(sellerId, ebookId);
  if (!SELLER_LEVEL.has(kind) && !ebook) return { ok: false, message: "Ebook introuvable." };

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
  } else if (kind === "banner") {
    previousPath = context.seller.banner_path;
    await supabase.from("sellers").update({ banner_path: path }).eq("id", sellerId).throwOnError();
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
    // Nouveau PDF : l'extrait existant est refait à partir de ses premières pages.
    if (kind === "pdf") {
      const { data: current } = await supabase.from("ebooks").select("sample_path").eq("id", ebook!.id).single().throwOnError();
      if (current.sample_path) {
        await writeSample(ebook!.id, sellerId, path, current.sample_path).catch((cause) =>
          console.error("[extrait] non mis à jour", { ebookId: ebook!.id, message: cause instanceof Error ? cause.message : String(cause) }),
        );
      }
    }
  }

  if (previousPath && previousPath !== path) {
    const { error } = await admin.storage.from(rules.bucket).remove([previousPath]);
    if (error) console.error("[stockage] ancien fichier non supprimé", { previousPath, message: error.message });
  }

  const labels = { cover: "Couverture", avatar: "Photo de profil", banner: "Bannière de la boutique", pdf: "Fichier PDF", epub: "Fichier EPUB" } as const;
  await logActivity({
    action: "fichier.envoye",
    message: `${labels[kind]} enregistré${ebook ? ` pour « ${ebook.title} »` : ""}.`,
    actorUserId: context.user.id,
    sellerId,
  });
  catalogChanged();
  return { ok: true, message: "Fichier enregistré." };
}

/** Écrit l'extrait gratuit (premières pages du PDF du livre) et supprime l'extrait précédent. */
async function writeSample(ebookId: string, sellerId: string, pdfPath: string, previousSample: string | null): Promise<void> {
  const admin = createAdminClient();
  const { data: book, error } = await admin.storage.from(FILES_BUCKET).download(pdfPath);
  if (error) throw new Error(`PDF introuvable : ${error.message}`);
  const sample = await firstPages(new Uint8Array(await book.arrayBuffer()));
  const path = `${uploadPrefix("pdf", sellerId, ebookId)}/extrait-${randomUUID()}.pdf`;
  const { error: uploadError } = await admin.storage.from(FILES_BUCKET).upload(path, sample, { contentType: "application/pdf" });
  if (uploadError) throw new Error(`Extrait non enregistré : ${uploadError.message}`);
  await (await createClient()).from("ebooks").update({ sample_path: path }).eq("id", ebookId).throwOnError();
  if (previousSample) {
    const { error: removeError } = await admin.storage.from(FILES_BUCKET).remove([previousSample]);
    if (removeError) console.error("[stockage] ancien extrait non supprimé", { previousSample, message: removeError.message });
  }
}

/** Crée ou refait l'extrait gratuit à partir du PDF de l'ebook : le vendeur n'envoie aucun fichier. */
export async function createSample(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getCurrentSeller();
  if (!context) return DENIED;
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { status: "error", message: "Demande invalide." };
  const ebook = await getSellerEbook(context.seller.id, id.data);
  if (!ebook) return { status: "error", message: "Ebook introuvable." };

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("ebooks")
    .select("sample_path, ebook_files(format, storage_path)")
    .eq("id", ebook.id)
    .single()
    .throwOnError();
  const pdf = current.ebook_files.find((file) => file.format === "pdf");
  if (!pdf) return { status: "error", message: `Ajoute d'abord le fichier PDF : l'extrait en reprend les ${SAMPLE_PAGES} premières pages.` };

  try {
    await writeSample(ebook.id, context.seller.id, pdf.storage_path, current.sample_path);
  } catch (cause) {
    console.error("[extrait] création impossible", { ebookId: ebook.id, message: cause instanceof Error ? cause.message : String(cause) });
    return { status: "error", message: "Ce PDF n'a pas pu être découpé. Vérifie qu'il s'ouvre sans mot de passe, puis réessaie." };
  }

  await logActivity({
    action: "extrait.cree",
    message: `Extrait gratuit créé (${SAMPLE_PAGES} premières pages) : « ${ebook.title} ».`,
    actorUserId: context.user.id,
    sellerId: context.seller.id,
  });
  catalogChanged();
  return { status: "success", message: `Extrait créé : les ${SAMPLE_PAGES} premières pages du PDF.` };
}

/** Retire l'extrait gratuit d'un ebook et supprime son fichier. */
export async function removeSample(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getCurrentSeller();
  if (!context) return DENIED;
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { status: "error", message: "Demande invalide." };
  const ebook = await getSellerEbook(context.seller.id, id.data);
  if (!ebook) return { status: "error", message: "Ebook introuvable." };

  const supabase = await createClient();
  const { data: current } = await supabase.from("ebooks").select("sample_path").eq("id", ebook.id).single().throwOnError();
  if (!current.sample_path) return { status: "success", message: "Aucun extrait à retirer." };
  await supabase.from("ebooks").update({ sample_path: null }).eq("id", ebook.id).throwOnError();
  const { error } = await createAdminClient().storage.from(FILES_BUCKET).remove([current.sample_path]);
  if (error) console.error("[stockage] extrait non supprimé", { path: current.sample_path, message: error.message });

  await logActivity({
    action: "extrait.retire",
    message: `Extrait gratuit retiré : « ${ebook.title} ».`,
    actorUserId: context.user.id,
    sellerId: context.seller.id,
  });
  catalogChanged();
  return { status: "success", message: "Extrait retiré." };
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
  linkTiktok: z.string().default(""),
  linkInstagram: z.string().default(""),
  linkYoutube: z.string().default(""),
  linkFacebook: z.string().default(""),
  linkWebsite: z.string().default(""),
});

const SOCIAL_FIELDS = {
  tiktok: "linkTiktok",
  instagram: "linkInstagram",
  youtube: "linkYoutube",
  facebook: "linkFacebook",
  website: "linkWebsite",
} as const satisfies Record<SocialNetwork, string>;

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

  // Réseaux : « @compte » ou lien du profil, complétés et vérifiés ici.
  const links = {} as Record<`link_${SocialNetwork}`, string | null>;
  const linkErrors: Record<string, string> = {};
  for (const network of SOCIAL_NETWORKS) {
    const field = SOCIAL_FIELDS[network];
    const value = normalizeSocialLink(network, input[field]);
    if (value === "invalide") {
      linkErrors[field] =
        network === "website"
          ? "Adresse de site non reconnue, par exemple monsite.fr."
          : `Lien ${SOCIAL_LABELS[network]} non reconnu. Écris @toncompte ou colle le lien de ton profil.`;
    } else {
      links[`link_${network}`] = value;
    }
  }
  if (Object.keys(linkErrors).length > 0) {
    return { status: "error", message: "Vérifie les champs signalés.", fieldErrors: linkErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("sellers")
    .update({
      ...links,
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

  await logActivity({ action: "profil.modifie", message: "Profil vendeur mis à jour.", actorUserId: context.user.id, sellerId: context.seller.id });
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
  await logActivity({
    level: result.ok ? "info" : "warning",
    action: "livraison.renvoyee",
    message: result.message,
    actorUserId: context.user.id,
    sellerId: context.seller.id,
    details: { orderId: orderId.data },
  });
  refresh();
  return { status: result.ok ? "success" : "error", message: result.message };
}

// Promotions -----------------------------------------------------------------------------------

const promotionSchema = z.object({
  id: z.uuid(),
  intent: z.enum(["enregistrer", "retirer"]),
  salePrice: z.string().trim().default(""),
  // Champs datetime-local, en heure de Paris.
  startsAt: z.string().trim().default(""),
  endsAt: z.string().trim().default(""),
});

/** Prix promo avec période facultative (dates saisies en heure de Paris). */
export async function updatePromotion(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getCurrentSeller();
  if (!context) return DENIED;
  const parsed = promotionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Vérifie le prix et les dates de la promotion." };
  const input = parsed.data;

  const ebook = await getSellerEbook(context.seller.id, input.id);
  if (!ebook) return { status: "error", message: "Ebook introuvable." };

  let update: { sale_price_cents: number | null; sale_starts_at: string | null; sale_ends_at: string | null };
  if (input.intent === "retirer") {
    update = { sale_price_cents: null, sale_starts_at: null, sale_ends_at: null };
  } else {
    const salePrice = parsePriceToCents(input.salePrice);
    const startsAt = input.startsAt ? parisLocalToIso(input.startsAt) : null;
    const endsAt = input.endsAt ? parisLocalToIso(input.endsAt) : null;
    const fieldErrors: Record<string, string> = {};
    if (input.startsAt && !startsAt) fieldErrors.startsAt = "Date de début invalide.";
    if (input.endsAt && !endsAt) fieldErrors.endsAt = "Date de fin invalide.";
    if (ebook.priceCents === null) fieldErrors.salePrice = "Fixe d'abord le prix normal de l'ebook.";
    else if (salePrice === null || salePrice < 50 || salePrice >= ebook.priceCents) {
      fieldErrors.salePrice = "Le prix promo doit être d'au moins 0,50 et inférieur au prix normal.";
    }
    if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) {
      fieldErrors.endsAt = "La fin doit venir après le début.";
    } else if (endsAt && new Date(endsAt) <= new Date()) {
      fieldErrors.endsAt = "Cette date est déjà passée : la promotion ne serait jamais visible.";
    }
    if (Object.keys(fieldErrors).length > 0) return { status: "error", message: "Vérifie la promotion.", fieldErrors };
    update = { sale_price_cents: salePrice, sale_starts_at: startsAt, sale_ends_at: endsAt };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("ebooks").update(update).eq("id", ebook.id).eq("seller_id", context.seller.id);
  if (error) throw new Error(`Promotion non enregistrée : ${error.message}`);

  await logActivity({
    action: input.intent === "retirer" ? "promotion.retiree" : "promotion.enregistree",
    message:
      input.intent === "retirer"
        ? `Promotion retirée : « ${ebook.title} ».`
        : `Promotion enregistrée : « ${ebook.title} » à ${input.salePrice} ${ebook.currency.toUpperCase()}.`,
    actorUserId: context.user.id,
    sellerId: context.seller.id,
  });
  catalogChanged();
  if (input.intent === "retirer") return { status: "success", message: "Promotion retirée." };
  const startsLater = update.sale_starts_at !== null && new Date(update.sale_starts_at) > new Date();
  return {
    status: "success",
    message: startsLater
      ? `Promotion enregistrée. Elle sera visible sur la boutique à partir du ${formatDayTime(update.sale_starts_at!)}.`
      : "Promotion enregistrée. Elle est visible sur la boutique.",
  };
}

// Assistant d'écriture IA ------------------------------------------------------------------------

export type WritingState = ActionState & { writing?: Writing; costDollars?: number; ebookId?: string };

const writingSchema = z.object({
  ebookId: z.union([z.literal(""), z.uuid()]).default(""),
  title: z.string().trim().min(1, "Indique le titre.").max(160),
  authorName: z.string().trim().max(120).default(""),
  summary: z.string().trim().min(20, "Écris au moins une ou deux phrases sur le livre.").max(4000),
});

export async function generateWriting(_previous: WritingState, formData: FormData): Promise<WritingState> {
  const context = await getCurrentSeller();
  if (!context) return DENIED;
  const parsed = writingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      message: "Vérifie les champs signalés.",
      fieldErrors: Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])),
    };
  }
  const input = parsed.data;
  if (input.ebookId && !(await getSellerEbook(context.seller.id, input.ebookId))) {
    return { status: "error", message: "Ebook introuvable." };
  }

  const result = await writeEbookCopy({ title: input.title, authorName: input.authorName, summary: input.summary });
  if (!result.ok) return { status: "error", message: result.message };

  await logActivity({
    action: "ia.texte",
    message: `Textes proposés par l'assistant pour « ${input.title} ».`,
    actorUserId: context.user.id,
    sellerId: context.seller.id,
    details: { costDollars: Number(result.costDollars.toFixed(4)) },
  });
  return {
    status: "success",
    message: "Voici les propositions. Relis-les avant de les utiliser.",
    writing: result.writing,
    costDollars: result.costDollars,
    ebookId: input.ebookId || undefined,
  };
}

export async function applyDescription(ebookId: string, description: string): Promise<AttachResult> {
  const context = await getCurrentSeller();
  if (!context) return { ok: false, message: DENIED.message! };
  const ebook = z.uuid().safeParse(ebookId).success ? await getSellerEbook(context.seller.id, ebookId) : null;
  if (!ebook) return { ok: false, message: "Ebook introuvable." };
  const text = description.trim().slice(0, 5000);

  const supabase = await createClient();
  const { error } = await supabase
    .from("ebooks")
    .update({ description: text })
    .eq("id", ebook.id)
    .eq("seller_id", context.seller.id);
  if (error) throw new Error(`Description non enregistrée : ${error.message}`);
  await logActivity({
    action: "ebook.modifie",
    message: `Description de « ${ebook.title} » remplacée par la proposition de l'assistant.`,
    actorUserId: context.user.id,
    sellerId: context.seller.id,
  });
  catalogChanged();
  return { ok: true, message: "Description enregistrée sur la fiche." };
}

// Utilisateurs (administrateur de la plateforme) -------------------------------------------------

const userActionSchema = z.object({
  userId: z.uuid(),
  intent: z.enum(["vendeur", "admin", "retirer-admin", "bloquer", "debloquer"]),
});

export async function manageUser(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getAdminContext();
  if (!context?.isPlatformAdmin) {
    return { status: "error", message: "Action réservée à l'administrateur de la plateforme." };
  }
  const parsed = userActionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Demande invalide." };
  const { userId, intent } = parsed.data;
  if (userId === context.user.id && intent !== "vendeur") {
    return { status: "error", message: "Tu ne peux pas modifier tes propres droits ni te bloquer." };
  }

  const admin = createAdminClient();
  const { data: target, error: userError } = await admin.auth.admin.getUserById(userId);
  if (userError || !target.user) return { status: "error", message: "Compte introuvable." };
  const email = target.user.email ?? userId;
  const localPart = email.split("@")[0] ?? "vendeur";
  let message: string;

  switch (intent) {
    case "vendeur": {
      const { data: existing } = await admin.from("sellers").select("id").eq("user_id", userId).maybeSingle();
      if (existing) return { status: "error", message: "Ce compte a déjà un profil vendeur." };
      const base = slugify(localPart, 50).padEnd(2, "0");
      const { data: taken } = await admin.from("sellers").select("slug").like("slug", `${base}%`);
      const slugs = new Set((taken ?? []).map((row) => row.slug));
      let slug = base;
      for (let suffix = 2; slugs.has(slug); suffix += 1) slug = `${base}-${suffix}`;
      await admin
        .from("sellers")
        .insert({ user_id: userId, slug, display_name: localPart.slice(0, 80) || "Vendeur" })
        .throwOnError();
      message = `${email} peut maintenant vendre (boutique /boutique/${slug}).`;
      break;
    }
    case "admin":
      await admin.from("platform_admins").upsert({ user_id: userId }).throwOnError();
      message = `${email} est maintenant administrateur.`;
      break;
    case "retirer-admin":
      await admin.from("platform_admins").delete().eq("user_id", userId).throwOnError();
      message = `${email} n'est plus administrateur.`;
      break;
    case "bloquer":
    case "debloquer": {
      const { error } = await admin.auth.admin.updateUserById(userId, {
        ban_duration: intent === "bloquer" ? "876000h" : "none",
      });
      if (error) throw new Error(`Compte non modifié : ${error.message}`);
      message = intent === "bloquer" ? `${email} est bloqué : il ne peut plus se connecter.` : `${email} est débloqué.`;
      break;
    }
  }

  await logActivity({
    level: intent === "bloquer" ? "warning" : "info",
    action: `utilisateur.${intent}`,
    message,
    actorUserId: context.user.id,
  });
  refresh();
  return { status: "success", message };
}

// Liens courts -----------------------------------------------------------------------------------

const shortLinkSchema = z.object({
  code: z.string().max(80).default(""),
  destination: z.union([z.literal("boutique"), z.uuid()]),
  source: z.enum(SHORT_LINK_SOURCES.map((item) => item.value) as [ShortLinkSource, ...ShortLinkSource[]]),
});

/** Crée foliorive.com/<mot>, vers la boutique ou un ebook du vendeur. */
export async function createShortLink(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getCurrentSeller();
  if (!context) return DENIED;
  const parsed = shortLinkSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Choisis la destination et le réseau du lien." };
  const code = normalizeShortCode(parsed.data.code);
  const problem = shortCodeProblem(code);
  if (problem) return { status: "error", message: "Vérifie le mot du lien.", fieldErrors: { code: problem } };

  const ebookId = parsed.data.destination === "boutique" ? null : parsed.data.destination;
  if (ebookId && !(await getSellerEbook(context.seller.id, ebookId))) return { status: "error", message: "Ebook introuvable." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("short_links")
    .insert({ code, seller_id: context.seller.id, ebook_id: ebookId, source: parsed.data.source });
  if (error?.code === UNIQUE_VIOLATION) {
    return { status: "error", message: "Vérifie le mot du lien.", fieldErrors: { code: `« ${code} » est déjà pris. Choisis un autre mot.` } };
  }
  if (error) throw new Error(`Lien court non créé : ${error.message}`);

  await logActivity({ action: "lien-court.cree", message: `Lien court créé : /${code}.`, actorUserId: context.user.id, sellerId: context.seller.id });
  refresh();
  return { status: "success", message: `Lien créé : ${siteUrl(`/${code}`).replace(/^https?:\/\//, "")}` };
}

export async function deleteShortLink(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const context = await getCurrentSeller();
  if (!context) return DENIED;
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { status: "error", message: "Lien introuvable." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("short_links")
    .delete()
    .eq("id", id.data)
    .eq("seller_id", context.seller.id)
    .select("code")
    .maybeSingle();
  if (error) throw new Error(`Lien court non supprimé : ${error.message}`);
  if (!data) return { status: "error", message: "Lien introuvable." };

  await logActivity({ action: "lien-court.supprime", message: `Lien court supprimé : /${data.code}.`, actorUserId: context.user.id, sellerId: context.seller.id });
  refresh();
  return { status: "success", message: `Lien /${data.code} supprimé.` };
}
