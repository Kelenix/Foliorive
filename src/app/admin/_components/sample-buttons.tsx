"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { createSample, removeSample } from "../actions";
import { FormMessage, initialActionState } from "./form-feedback";

/** Crée l'extrait à partir du PDF, ou le retire. */
export function SampleButtons({ ebookId, hasSample }: { ebookId: string; hasSample: boolean }) {
  const [created, create, creating] = useActionState(createSample, initialActionState);
  const [removed, remove, removing] = useActionState(removeSample, initialActionState);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <form action={create}>
          <input type="hidden" name="id" value={ebookId} />
          <Button type="submit" size="sm" disabled={creating || removing}>
            {creating ? "Création…" : hasSample ? "Refaire l'extrait" : "Créer l'extrait"}
          </Button>
        </form>
        {hasSample ? (
          <form action={remove}>
            <input type="hidden" name="id" value={ebookId} />
            <Button type="submit" variant="outline" size="sm" disabled={creating || removing}>
              Retirer l&apos;extrait
            </Button>
          </form>
        ) : null}
      </div>
      <FormMessage state={created.status !== "idle" ? created : removed} />
    </div>
  );
}
