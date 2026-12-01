"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { moderateReview } from "../avis/actions";
import { initialActionState } from "./form-feedback";

/** Masquer un avis (avec sa raison) ou l'afficher à nouveau. */
export function ReviewModeration({
  reviewId,
  hidden,
  reasons,
}: {
  reviewId: string;
  hidden: boolean;
  reasons: Record<string, string>;
}) {
  const [state, action, pending] = useActionState(moderateReview, initialActionState);
  const selectId = `raison-${reviewId}`;
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="reviewId" value={reviewId} />
      {hidden ? (
        <Button type="submit" name="intent" value="afficher" size="sm" variant="outline" disabled={pending}>
          Afficher à nouveau
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={selectId} className="sr-only">
            Raison
          </label>
          <select
            id={selectId}
            name="reason"
            defaultValue=""
            required
            className="h-9 max-w-full rounded-lg border border-input bg-papier px-2 text-sm"
          >
            <option value="" disabled>
              Raison pour masquer…
            </option>
            {Object.entries(reasons).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <Button type="submit" name="intent" value="masquer" size="sm" variant="outline" disabled={pending}>
            Masquer
          </Button>
        </div>
      )}
      {state.message ? (
        <p role="status" className={state.status === "error" ? "text-xs text-destructive" : "text-xs text-vert"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
