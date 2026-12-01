"use client";

import { useId, useState } from "react";
import { Label } from "@/components/ui/label";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { attachUpload, requestUpload } from "../actions";

type Kind = "cover" | "avatar" | "banner" | "pdf" | "epub" | "sample";

const ACCEPT: Record<Kind, string> = {
  cover: "image/jpeg,image/png,image/webp",
  avatar: "image/jpeg,image/png,image/webp",
  banner: "image/jpeg,image/png,image/webp",
  pdf: "application/pdf,.pdf",
  epub: "application/epub+zip,.epub",
  sample: "application/pdf,.pdf,application/epub+zip,.epub",
};

/** Certains systèmes ne donnent pas de type aux fichiers EPUB : on le déduit de l'extension. */
function fileType(file: File): string {
  if (file.type) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".epub")) return "application/epub+zip";
  if (name.endsWith(".pdf")) return "application/pdf";
  return "";
}

type Status = { state: "idle" | "busy" | "done" | "error"; message?: string };

/**
 * Envoi direct du navigateur vers le stockage : le serveur vérifie le compte et délivre une
 * adresse signée, puis relit le fichier reçu avant de l'enregistrer.
 */
export function UploadField({
  kind,
  ebookId = null,
  label,
  hint,
}: {
  kind: Kind;
  ebookId?: string | null;
  label: string;
  hint: string;
}) {
  const id = useId();
  const [status, setStatus] = useState<Status>({ state: "idle" });

  async function upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    const type = fileType(file);
    setStatus({ state: "busy", message: "Envoi en cours…" });
    try {
      const ticket = await requestUpload({ kind, ebookId, size: file.size, type });
      if (!ticket.ok) {
        setStatus({ state: "error", message: ticket.message });
        return;
      }
      const { error } = await createBrowserSupabase()
        .storage.from(ticket.bucket)
        .uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: type });
      if (error) {
        setStatus({ state: "error", message: "L'envoi a échoué. Vérifie ta connexion et réessaie." });
        return;
      }
      const result = await attachUpload({ kind, ebookId, path: ticket.path });
      setStatus({ state: result.ok ? "done" : "error", message: result.message });
    } catch (error) {
      console.error("[envoi] échec", error);
      setStatus({ state: "error", message: "Un souci est survenu pendant l'envoi. Réessaie." });
    } finally {
      input.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        type="file"
        accept={ACCEPT[kind]}
        disabled={status.state === "busy"}
        onChange={(event) => upload(event.currentTarget)}
        aria-describedby={`${id}-hint ${id}-status`}
        className="block w-full text-sm file:mr-3 file:h-10 file:cursor-pointer file:rounded-lg file:border-0 file:bg-secondary file:px-4 file:font-semibold file:text-encre hover:file:bg-muted disabled:opacity-60"
      />
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        {hint}
      </p>
      <p
        id={`${id}-status`}
        role="status"
        className={status.state === "error" ? "text-sm text-destructive" : "text-sm text-vert"}
      >
        {status.message}
      </p>
    </div>
  );
}
