import { cn } from "@/lib/utils";

/**
 * Icône seule : une page au coin plié, d'après public/brand/foliorive-logo.png.
 * Sert aussi de favicon (src/app/icon.svg). La version claire va sur fond vert.
 */
export function PageIcon({ className, tone = "fonce" }: { className?: string; tone?: "fonce" | "clair" }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7 shrink-0", className)}>
      <path
        d="M8 2.5h10.7L28 11.8V26a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V6.5a4 4 0 0 1 4-4Z"
        fill={tone === "clair" ? "#FFF8F0" : "#1F5950"}
      />
      <path d="M18.7 2.5 28 11.8h-7a2.3 2.3 0 0 1-2.3-2.3Z" fill="#FFC6A6" />
    </svg>
  );
}

/** Logo complet : l'icône et le mot Foliorive en Fraunces SemiBold. */
export function Logo({ className, tone = "fonce" }: { className?: string; tone?: "fonce" | "clair" }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <PageIcon tone={tone} />
      <span
        className={cn(
          "font-heading text-2xl font-semibold tracking-tight",
          tone === "clair" ? "text-ivoire" : "text-encre",
        )}
      >
        Foliorive
      </span>
    </span>
  );
}
