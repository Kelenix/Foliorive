import { buttonVariants } from "@/components/ui/button";
import { type EbookFormat, formatLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Un bouton « Télécharger mon ebook » par format disponible. Chaque clic demande au serveur
 * un nouveau lien temporaire : rien n'expire côté lecteur.
 */
export function DownloadButtons({
  formats,
  query,
}: {
  formats: EbookFormat[];
  query: { jeton: string } | { commande: string };
}) {
  const ordered = (["pdf", "epub"] as const).filter((format) => formats.includes(format));
  return (
    <div className="flex w-full flex-col items-center gap-3">
      {ordered.map((format, index) => {
        const params = new URLSearchParams({ ...query, format });
        return (
          <a
            key={format}
            href={`/api/telechargement?${params.toString()}`}
            rel="nofollow"
            className={cn(
              buttonVariants({ size: "lg", variant: index === 0 ? "default" : "outline" }),
              "w-full max-w-sm",
            )}
          >
            Télécharger mon ebook{ordered.length > 1 ? ` (${formatLabel(format)})` : ""}
          </a>
        );
      })}
    </div>
  );
}
