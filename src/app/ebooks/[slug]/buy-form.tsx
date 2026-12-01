"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * Formulaire classique (sans JavaScript obligatoire) qui part vers /api/checkout, lequel
 * redirige directement vers Stripe Checkout. Sur téléphone, il reste fixé en bas de l'écran.
 */
export function BuyForm({ ebookId, price, title }: { ebookId: string; price: string; title: string }) {
  const [pending, setPending] = useState(false);

  // Retour arrière depuis Stripe : la page sort du cache du navigateur, on réactive le bouton.
  useEffect(() => {
    const reset = () => setPending(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  return (
    <form
      action="/api/checkout"
      method="post"
      onSubmit={() => setPending(true)}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
    >
      <input type="hidden" name="ebookId" value={ebookId} />
      <div className="mx-auto flex max-w-xl items-center gap-3 lg:mx-0 lg:block">
        <p className="shrink-0 text-lg font-semibold lg:hidden" aria-hidden="true">
          {price}
        </p>
        <Button
          type="submit"
          size="lg"
          disabled={pending}
          aria-label={`Acheter l'ebook ${title} pour ${price}`}
          className="h-13 flex-1 text-base lg:w-full lg:max-w-sm"
        >
          {pending ? "Ouverture du paiement…" : "Acheter l'ebook"}
        </Button>
      </div>
      <p className="mx-auto mt-2 max-w-xl text-center text-xs text-muted-foreground lg:mx-0 lg:max-w-sm lg:text-sm">
        Achat sans compte. Lien de téléchargement envoyé par e-mail.
      </p>
    </form>
  );
}
