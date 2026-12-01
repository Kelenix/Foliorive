"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { resendOrderLink } from "../actions";
import { initialActionState } from "./form-feedback";

export function ResendButton({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(resendOrderLink, initialActionState);

  return (
    <form action={action} className="space-y-1">
      <input type="hidden" name="orderId" value={orderId} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending ? "Envoi…" : "Renvoyer le lien"}
      </Button>
      {state.message ? (
        <p role="status" className={state.status === "error" ? "text-xs text-destructive" : "text-xs text-vert"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
