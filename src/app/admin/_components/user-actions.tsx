"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { manageUser } from "../actions";
import { initialActionState } from "./form-feedback";

type Intent = "vendeur" | "admin" | "retirer-admin" | "bloquer" | "debloquer";

const LABELS: Record<Intent, string> = {
  vendeur: "Autoriser à vendre",
  admin: "Rendre administrateur",
  "retirer-admin": "Retirer l'administration",
  bloquer: "Bloquer",
  debloquer: "Débloquer",
};

export function UserActions({ userId, intents }: { userId: string; intents: Intent[] }) {
  const [state, action, pending] = useActionState(manageUser, initialActionState);
  if (intents.length === 0) return null;
  return (
    <form action={action} className="space-y-1">
      <input type="hidden" name="userId" value={userId} />
      <div className="flex flex-wrap gap-2">
        {intents.map((intent) => (
          <Button
            key={intent}
            type="submit"
            name="intent"
            value={intent}
            size="sm"
            variant={intent === "bloquer" ? "destructive" : "outline"}
            disabled={pending}
          >
            {LABELS[intent]}
          </Button>
        ))}
      </div>
      {state.message ? (
        <p role="status" className={state.status === "error" ? "text-xs text-destructive" : "text-xs text-vert"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
