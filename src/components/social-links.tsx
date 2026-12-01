import { Globe } from "lucide-react";
import { SOCIAL_LABELS, type SocialNetwork } from "@/lib/social";

/** Logos simplifiés, dans la couleur du texte (aucune image ni script tiers). */
function NetworkIcon({ network }: { network: SocialNetwork }) {
  const common = { viewBox: "0 0 24 24", className: "size-5", "aria-hidden": true } as const;
  switch (network) {
    case "tiktok":
      return (
        <svg {...common} fill="currentColor">
          <path d="M16.6 3c.3 2.2 1.6 3.7 3.9 3.9v3.2c-1.4.1-2.7-.3-3.9-1v6.3c0 3.6-3.1 6.2-6.6 5.5-2.4-.5-4.2-2.6-4.3-5-.2-3.3 2.6-5.9 5.9-5.6v3.3c-1.3-.3-2.7.6-2.8 2-.1 1.2.8 2.3 2 2.4 1.3.1 2.4-.9 2.4-2.2V3h3.4Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth={2}>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...common} fill="currentColor">
          <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z" />
        </svg>
      );
    case "facebook":
      return (
        <svg {...common} fill="currentColor">
          <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1Z" />
        </svg>
      );
    case "website":
      return <Globe className="size-5" aria-hidden="true" />;
  }
}

/** Icônes rondes vers les réseaux du vendeur, sur sa page boutique. */
export function SocialLinks({ links, name }: { links: { network: SocialNetwork; url: string }[]; name: string }) {
  if (links.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2.5" aria-label={`Retrouver ${name} sur les réseaux`}>
      {links.map(({ network, url }) => (
        <li key={network}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={network === "website" ? `Site web de ${name}` : `${name} sur ${SOCIAL_LABELS[network]}`}
            title={SOCIAL_LABELS[network]}
            className="flex size-11 items-center justify-center rounded-full bg-papier text-encre ring-1 ring-encre/15 transition-colors hover:bg-vert hover:text-ivoire hover:ring-vert"
          >
            <NetworkIcon network={network} />
          </a>
        </li>
      ))}
    </ul>
  );
}
