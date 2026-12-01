"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parsePriceToCents } from "@/lib/format";
import type { SaleStatus } from "@/lib/pricing";
import { updatePromotion } from "../actions";
import { FieldError, FormMessage, initialActionState, keepValuesOnSubmit } from "./form-feedback";

type PromotionValues = {
  ebookId: string;
  priceCents: number | null;
  currencyLabel: string;
  salePrice: string;
  startsAt: string;
  endsAt: string;
  status: SaleStatus;
  /** Dates lisibles, heure de Paris (« 2 décembre à 15:41 »). */
  startsLabel: string | null;
  endsLabel: string | null;
};

/** Dit clairement si la promotion se voit sur la boutique, et sinon pourquoi. */
function PromotionStatus({ status, startsLabel, endsLabel }: Pick<PromotionValues, "status" | "startsLabel" | "endsLabel">) {
  if (status === "en-cours") {
    return (
      <p className="rounded-xl bg-peche-pale px-4 py-3 text-sm font-medium text-encre">
        Promotion en cours sur la boutique{endsLabel ? `, jusqu'au ${endsLabel}` : ""}.
      </p>
    );
  }
  if (status === "programmee") {
    return (
      <p role="status" className="rounded-xl border border-vert/30 bg-secondary px-4 py-3 text-sm text-encre">
        <span className="font-semibold">Promotion programmée : pas encore visible sur la boutique.</span> Elle commencera le{" "}
        {startsLabel}. Pour la lancer tout de suite, vide le champ « Début » puis enregistre.
      </p>
    );
  }
  if (status === "terminee") {
    return (
      <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm text-encre">
        Promotion terminée le {endsLabel} : la boutique affiche de nouveau le prix normal.
      </p>
    );
  }
  return null;
}

/** Prix promo avec dates facultatives (heure de Paris). La remise s'affiche en direct. */
export function PromotionForm({ values }: { values: PromotionValues }) {
  const [state, action, pending] = useActionState(updatePromotion, initialActionState);
  const [salePrice, setSalePrice] = useState(values.salePrice);
  const saleCents = parsePriceToCents(salePrice);
  const discount =
    values.priceCents && saleCents && saleCents < values.priceCents ? Math.round((1 - saleCents / values.priceCents) * 100) : null;

  if (values.priceCents === null) {
    return <p className="text-sm text-muted-foreground">Fixe d&apos;abord le prix normal de l&apos;ebook pour pouvoir le mettre en promotion.</p>;
  }

  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="space-y-5" noValidate>
      <input type="hidden" name="id" value={values.ebookId} />
      <PromotionStatus status={values.status} startsLabel={values.startsLabel} endsLabel={values.endsLabel} />

      <div className="space-y-2">
        <Label htmlFor="salePrice">Prix promo ({values.currencyLabel}, TTC)</Label>
        <div className="flex items-center gap-3">
          <Input
            id="salePrice"
            name="salePrice"
            inputMode="decimal"
            placeholder="6,90"
            value={salePrice}
            onChange={(event) => setSalePrice(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors?.salePrice)}
            className="max-w-40"
          />
          {discount !== null && discount > 0 ? (
            <span className="rounded-full bg-peche px-3 py-1 text-sm font-bold text-encre">-{discount} %</span>
          ) : null}
        </div>
        <FieldError state={state} name="salePrice" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="startsAt">Début (facultatif)</Label>
          <Input id="startsAt" name="startsAt" type="datetime-local" defaultValue={values.startsAt} aria-invalid={Boolean(state.fieldErrors?.startsAt)} />
          <FieldError state={state} name="startsAt" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endsAt">Fin (facultatif)</Label>
          <Input id="endsAt" name="endsAt" type="datetime-local" defaultValue={values.endsAt} aria-invalid={Boolean(state.fieldErrors?.endsAt)} />
          <FieldError state={state} name="endsAt" />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Heure de Paris. Sans date de début, la promotion commence tout de suite ; sans date de fin, elle dure jusqu&apos;à ce que tu la retires.</p>

      <FormMessage state={state} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="intent" value="enregistrer" disabled={pending}>
          Enregistrer la promotion
        </Button>
        {values.salePrice ? (
          <Button type="submit" name="intent" value="retirer" variant="outline" disabled={pending}>
            Retirer la promotion
          </Button>
        ) : null}
      </div>
    </form>
  );
}
