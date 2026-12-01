import { cn } from "@/lib/utils";

/**
 * Icône seule : une page au coin plié, d'après public/brand/foliorive-logo.png.
 * Sert aussi de favicon (src/app/icon.svg).
 */
export function PageIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7 shrink-0", className)}>
      <path d="M8 2.5h10.7L28 11.8V26a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V6.5a4 4 0 0 1 4-4Z" fill="#1F5950" />
      <path d="M18.7 2.5 28 11.8h-7a2.3 2.3 0 0 1-2.3-2.3Z" fill="#FFC6A6" />
    </svg>
  );
}

/** Logo complet : l'icône et le mot Foliorive en Fraunces SemiBold. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <PageIcon />
      <span className="font-heading text-2xl font-semibold tracking-tight text-encre">Foliorive</span>
    </span>
  );
}
