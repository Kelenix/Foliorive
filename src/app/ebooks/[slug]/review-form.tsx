"use client";

import { Star } from "lucide-react";
import { type FormEvent, startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { deleteReview, type ReviewActionState, saveReview } from "./actions";

const initial: ReviewActionState = { status: "idle" };
const STAR_WORDS = ["", "Pas du tout aimé", "Pas convaincu", "Correct", "Bien aimé", "Adoré"];

/** Envoie sans vider les champs : une erreur ne fait pas perdre le texte saisi. */
function keepValues(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}

function Message({ state }: { state: ReviewActionState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={cn("rounded-lg px-4 py-3 text-sm", state.status === "error" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-vert")}
    >
      {state.message}
    </p>
  );
}

export function ReviewForm({
  ebookId,
  defaults,
  existing,
}: {
  ebookId: string;
  defaults: { rating: number; authorName: string; body: string };
  existing: boolean;
}) {
  const [state, action, pending] = useActionState(saveReview, initial);
  const [rating, setRating] = useState(defaults.rating);
  const [hovered, setHovered] = useState(0);
  const shown = hovered || rating;
  const errors = state.fieldErrors ?? {};

  return (
    <form onSubmit={keepValues(action)} className="space-y-5">
      <input type="hidden" name="ebookId" value={ebookId} />

      <fieldset aria-describedby={errors.rating ? "rating-error" : undefined}>
        <legend className="text-sm font-medium">Ta note</legend>
        <div className="mt-2 flex items-center gap-3">
          <div className="flex" onMouseLeave={() => setHovered(0)}>
            {[1, 2, 3, 4, 5].map((value) => (
              <label key={value} className="relative cursor-pointer p-1" onMouseEnter={() => setHovered(value)}>
                <input
                  type="radio"
                  name="rating"
                  value={value}
                  checked={rating === value}
                  onChange={() => setRating(value)}
                  className="peer sr-only"
                />
                <span className="sr-only">{`${value} sur 5, ${STAR_WORDS[value]}`}</span>
                <Star
                  aria-hidden="true"
                  className={cn(
                    "size-9 rounded peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                    value <= shown ? "fill-vert text-vert" : "fill-transparent text-encre/30",
                  )}
                />
              </label>
            ))}
          </div>
          <span className="text-sm text-muted-foreground" aria-hidden="true">
            {STAR_WORDS[shown]}
          </span>
        </div>
        {errors.rating ? (
          <p id="rating-error" className="mt-1 text-sm text-destructive">
            {errors.rating}
          </p>
        ) : null}
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="review-name">Ton prénom ou un pseudo</Label>
        <Input
          id="review-name"
          name="authorName"
          defaultValue={defaults.authorName}
          maxLength={40}
          autoComplete="given-name"
          aria-invalid={Boolean(errors.authorName)}
          aria-describedby="review-name-hint"
          className="max-w-xs bg-papier"
        />
        <p id="review-name-hint" className="text-xs text-muted-foreground">
          {errors.authorName ? <span className="text-destructive">{errors.authorName} </span> : null}
          Affiché sous ton avis. Ton adresse e-mail reste privée.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="review-body">Ton avis (facultatif)</Label>
        <Textarea
          id="review-body"
          name="body"
          defaultValue={defaults.body}
          maxLength={2000}
          rows={5}
          placeholder="Ce que tu as aimé, à qui tu le conseillerais…"
          aria-invalid={Boolean(errors.body)}
          className="bg-papier"
        />
        {errors.body ? <p className="text-sm text-destructive">{errors.body}</p> : null}
      </div>

      <Message state={state} />
      <Button type="submit" size="lg" disabled={pending} className="h-12 rounded-xl px-6">
        {pending ? "Envoi…" : existing ? "Mettre à jour mon avis" : "Publier mon avis"}
      </Button>
    </form>
  );
}

export function DeleteReviewButton({ ebookId }: { ebookId: string }) {
  const [state, action, pending] = useActionState(deleteReview, initial);
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm("Supprimer ton avis ? Il disparaîtra de la fiche.")) event.preventDefault();
      }}
      className="space-y-2"
    >
      <input type="hidden" name="ebookId" value={ebookId} />
      <Button type="submit" variant="link" size="sm" disabled={pending} className="h-auto px-0 text-destructive">
        Supprimer mon avis
      </Button>
      <Message state={state} />
    </form>
  );
}
