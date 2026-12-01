import { describe, expect, it } from "vitest";
import { effectivePrice, isSaleActive } from "./pricing";

const now = new Date("2026-12-10T12:00:00Z");
const base = { priceCents: 1000, salePriceCents: 700, saleStartsAt: null, saleEndsAt: null };

describe("prix promo", () => {
  it("s'applique sans dates, avec la remise arrondie", () => {
    expect(effectivePrice(base, now)).toEqual({
      amountCents: 700,
      listCents: 1000,
      onSale: true,
      discountPercent: 30,
      saleEndsAt: null,
    });
  });

  it("respecte la période", () => {
    expect(isSaleActive({ ...base, saleStartsAt: "2026-12-11T00:00:00Z" }, now)).toBe(false);
    expect(isSaleActive({ ...base, saleEndsAt: "2026-12-10T12:00:00Z" }, now)).toBe(false);
    expect(isSaleActive({ ...base, saleStartsAt: "2026-12-01T00:00:00Z", saleEndsAt: "2026-12-31T00:00:00Z" }, now)).toBe(true);
  });

  it("revient au prix normal hors promotion", () => {
    expect(effectivePrice({ ...base, salePriceCents: null }, now)).toMatchObject({ amountCents: 1000, onSale: false, discountPercent: 0 });
  });

  it("ignore un prix promo incohérent ou un ebook sans prix", () => {
    expect(isSaleActive({ ...base, salePriceCents: 1200 }, now)).toBe(false);
    expect(effectivePrice({ ...base, priceCents: null }, now)).toBeNull();
  });
});
