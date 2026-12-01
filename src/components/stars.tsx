import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const decimal = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** « 4,5 » : une note avec une décimale, à la française. */
export function formatRating(value: number): string {
  return decimal.format(value);
}

/** Cinq étoiles, pleines jusqu'à la note arrondie. La note est aussi dite en mots. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  const filled = Math.round(rating);
  return (
    <span role="img" aria-label={`${formatRating(rating)} sur 5`} className={cn("inline-flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((index) => (
        <Star
          key={index}
          aria-hidden="true"
          className={cn("size-[1em]", index <= filled ? "fill-vert text-vert" : "fill-transparent text-encre/25")}
        />
      ))}
    </span>
  );
}
