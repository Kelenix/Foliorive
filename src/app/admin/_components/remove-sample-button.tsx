"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { removeSample } from "../actions";
import { FormMessage, initialActionState } from "./form-feedback";

export function RemoveSampleButton({ ebookId }: { ebookId: string }) {
  const [state, action, pending] = useActionState(removeSample, initialActionState);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={ebookId} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        Retirer l&apos;extrait
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
