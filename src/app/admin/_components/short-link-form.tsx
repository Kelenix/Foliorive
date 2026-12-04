"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SHORT_CODE_MAX, SHORT_LINK_SOURCES } from "@/lib/short-links";
import { createShortLink, deleteShortLink } from "../actions";
import { FieldError, FormMessage, initialActionState, keepValuesOnSubmit } from "./form-feedback";

const SELECT = "h-11 w-full rounded-lg border border-input bg-card px-3 text-base";

/** Nouveau lien court : le mot, la page de destination et le réseau où il sera partagé. */
export function ShortLinkForm({ host, ebooks }: { host: string; ebooks: { id: string; title: string }[] }) {
  const [state, action, pending] = useActionState(createShortLink, initialActionState);
  return (
    <form onSubmit={keepValuesOnSubmit(action)} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="code">Mot du lien</Label>
        <div className="flex items-center overflow-hidden rounded-lg border border-input bg-card focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
          <span className="shrink-0 pl-3 text-muted-foreground">{host}/</span>
          <Input
            id="code"
            name="code"
            required
            maxLength={SHORT_CODE_MAX}
            placeholder="ig"
            autoComplete="off"
            aria-describedby="code-hint"
            aria-invalid={Boolean(state.fieldErrors?.code)}
            className="border-0 pl-0.5 focus-visible:ring-0"
          />
        </div>
        <p id="code-hint" className="text-xs text-muted-foreground">
          Court et facile à retenir : ig, tiktok, 100, recettes… Lettres, chiffres et tirets.
        </p>
        <FieldError state={state} name="code" />
      </div>

      <div className="grid gap-5">
        <div className="space-y-2">
          <Label htmlFor="destination">Il mène vers</Label>
          <select id="destination" name="destination" defaultValue="boutique" className={SELECT}>
            <option value="boutique">Ma boutique (tous mes ebooks)</option>
            {ebooks.map((ebook) => (
              <option key={ebook.id} value={ebook.id}>
                {ebook.title}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="source">Partagé sur</Label>
          <select id="source" name="source" defaultValue="instagram" aria-describedby="source-hint" className={SELECT}>
            {SHORT_LINK_SOURCES.map((source) => (
              <option key={source.value} value={source.value}>
                {source.label}
              </option>
            ))}
          </select>
          <p id="source-hint" className="text-xs text-muted-foreground">
            Les visites venues de ce lien apparaissent sous ce nom dans Provenance.
          </p>
        </div>
      </div>

      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>
        {pending ? "Création…" : "Créer le lien"}
      </Button>
    </form>
  );
}

export function DeleteShortLinkButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(deleteShortLink, initialActionState);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="ghost" size="sm" disabled={pending} className="text-destructive hover:text-destructive">
        {pending ? "Suppression…" : "Supprimer"}
      </Button>
      {state.status === "error" ? <FormMessage state={state} /> : null}
    </form>
  );
}
