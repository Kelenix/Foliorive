export type PriceFields = {
  priceCents: number | null;
  salePriceCents: number | null;
  saleStartsAt: string | null;
  saleEndsAt: string | null;
};

export type EffectivePrice = {
  /** Prix payé aujourd'hui. */
  amountCents: number;
  /** Prix normal. */
  listCents: number;
  onSale: boolean;
  /** Remise arrondie, par exemple 30 pour « -30 % ». */
  discountPercent: number;
  /** Fin de la promotion en cours, si elle en a une. */
  saleEndsAt: string | null;
};

export type SaleStatus = "aucune" | "programmee" | "en-cours" | "terminee";

/** Où en est la promotion : une promo programmée existe mais n'est pas encore visible. */
export function saleStatus(fields: PriceFields, now: Date = new Date()): SaleStatus {
  if (fields.salePriceCents === null || fields.priceCents === null) return "aucune";
  if (fields.salePriceCents >= fields.priceCents) return "aucune";
  if (fields.saleStartsAt && new Date(fields.saleStartsAt) > now) return "programmee";
  if (fields.saleEndsAt && new Date(fields.saleEndsAt) <= now) return "terminee";
  return "en-cours";
}

/** La promotion s'applique si elle existe et si la date du jour est dans sa période. */
export function isSaleActive(fields: PriceFields, now: Date = new Date()): boolean {
  return saleStatus(fields, now) === "en-cours";
}

export function effectivePrice(fields: PriceFields, now: Date = new Date()): EffectivePrice | null {
  if (fields.priceCents === null) return null;
  const onSale = isSaleActive(fields, now);
  const amountCents = onSale ? fields.salePriceCents! : fields.priceCents;
  return {
    amountCents,
    listCents: fields.priceCents,
    onSale,
    discountPercent: onSale ? Math.round((1 - amountCents / fields.priceCents) * 100) : 0,
    saleEndsAt: onSale ? fields.saleEndsAt : null,
  };
}
