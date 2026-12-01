"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { setEbookStatus } from "../actions";
import { FormMessage, initialActionState } from "./form-feedback";

export function StatusActions({ ebookId, published }: { ebookId: string; published: boolean }) {
  const [state, action, pending] = useActionState(setEbookStatus, initialActionState);

  return (
    <div className="space-y-3">
      <form action={action}>
        <input type="hidden" name="id" value={ebookId} />
        <input type="hidden" name="status" value={published ? "unpublished" : "published"} />
        <Button type="submit" variant={published ? "outline" : "default"} disabled={pending}>
          {published ? "Dépublier" : "Publier"}
        </Button>
      </form>
      <FormMessage state={state} />
    </div>
  );
}
