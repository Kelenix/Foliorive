"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateEbook } from "../actions";
import { FieldError, FormMessage, initialActionState, keepValuesOnSubmit } from "./form-feedback";

type EbookFormValues = {
  id: string;
  title: string;
  authorName: string;
  description: string;
  price: string;
  slug: string;
  slugLocked: boolean;
  currencyLabel: string;
};

export function EbookForm({ ebook }: { ebook: EbookFormValues }) {
  const [state, action, pending] = useActionState(updateEbook, initialActionState);

  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="space-y-6" noValidate>
      <input type="hidden" name="id" value={ebook.id} />

      <div className="space-y-2">
        <Label htmlFor="title">Titre</Label>
        <Input id="title" name="title" defaultValue={ebook.title} required maxLength={160} aria-invalid={Boolean(state.fieldErrors?.title)} />
        <FieldError state={state} name="title" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="authorName">Auteur</Label>
        <Input id="authorName" name="authorName" defaultValue={ebook.authorName} maxLength={120} aria-invalid={Boolean(state.fieldErrors?.authorName)} />
        <FieldError state={state} name="authorName" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" defaultValue={ebook.description} rows={8} maxLength={5000} />
        <FieldError state={state} name="description" />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="price">Prix ({ebook.currencyLabel}, TTC)</Label>
          <Input
            id="price"
            name="price"
            inputMode="decimal"
            placeholder="9,90"
            defaultValue={ebook.price}
            aria-invalid={Boolean(state.fieldErrors?.price)}
          />
          <FieldError state={state} name="price" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="slug">Adresse de la fiche</Label>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <span className="shrink-0">/ebooks/</span>
            <Input
              id="slug"
              name="slug"
              defaultValue={ebook.slug}
              readOnly={ebook.slugLocked}
              aria-describedby="slug-hint"
              aria-invalid={Boolean(state.fieldErrors?.slug)}
            />
          </div>
          <p id="slug-hint" className="text-xs text-muted-foreground">
            {ebook.slugLocked
              ? "Figée depuis la première publication : les liens déjà partagés restent valables."
              : "Se fige à la première publication."}
          </p>
          <FieldError state={state} name="slug" />
        </div>
      </div>

      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}
