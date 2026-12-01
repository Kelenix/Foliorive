import { Badge } from "@/components/ui/badge";
import type { SaleStatus } from "@/lib/pricing";

/** « En promotion » si elle se voit sur la boutique, « Promo programmée » si elle commence plus tard. */
export function PromotionBadge({ status }: { status: SaleStatus }) {
  if (status === "en-cours") return <Badge className="bg-peche text-encre">En promotion</Badge>;
  if (status === "programmee") {
    return (
      <Badge variant="outline" className="border-vert/40 text-vert">
        Promo programmée
      </Badge>
    );
  }
  return null;
}
