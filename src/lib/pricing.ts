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

/** La promotion s'applique si elle existe et si la date du jour est dans sa période. */
export function isSaleActive(fields: PriceFields, now: Date = new Date()): boolean {
  if (fields.salePriceCents === null || fields.priceCents === null) return false;
  if (fields.salePriceCents >= fields.priceCents) return false;
  if (fields.saleStartsAt && new Date(fields.saleStartsAt) > now) return false;
  if (fields.saleEndsAt && new Date(fields.saleEndsAt) <= now) return false;
  return true;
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
