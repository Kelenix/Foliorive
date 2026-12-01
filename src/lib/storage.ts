import "server-only";
import { appEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

/** Couvertures et photos de profil : lisibles par tous. */
export const MEDIA_BUCKET = "public-media";
/** PDF et EPUB : privés, ne sortent que par un lien signé. */
export const FILES_BUCKET = "ebook-files";

export const DOWNLOAD_LINK_TTL_SECONDS = 5 * 60;

export const UPLOAD_RULES = {
  cover: { bucket: MEDIA_BUCKET, maxBytes: 5 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] },
  avatar: { bucket: MEDIA_BUCKET, maxBytes: 5 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] },
  banner: { bucket: MEDIA_BUCKET, maxBytes: 5 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] },
  pdf: { bucket: FILES_BUCKET, maxBytes: 50 * 1024 * 1024, types: ["application/pdf"] },
  epub: { bucket: FILES_BUCKET, maxBytes: 50 * 1024 * 1024, types: ["application/epub+zip"] },
  // Extrait gratuit : quelques pages, donc plus léger que le livre.
  sample: { bucket: FILES_BUCKET, maxBytes: 20 * 1024 * 1024, types: ["application/pdf", "application/epub+zip"] },
} as const;

export type UploadKind = keyof typeof UPLOAD_RULES;

export function publicMediaUrl(path: string | null): string | null {
  if (!path) return null;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${appEnv().NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${encoded}`;
}

/** Lien de téléchargement temporaire, à produire uniquement après vérification de l'accès. */
export async function createDownloadLink(storagePath: string, fileName: string): Promise<string> {
  const { data, error } = await createAdminClient()
    .storage.from(FILES_BUCKET)
    .createSignedUrl(storagePath, DOWNLOAD_LINK_TTL_SECONDS, { download: fileName });
  if (error) throw new Error(`Lien de téléchargement impossible : ${error.message}`);
  return data.signedUrl;
}
