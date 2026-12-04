import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { brand } from "@/lib/brand";
import { siteUrl } from "@/lib/env";

const SHOP_LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/#catalogue", label: "Tous les ebooks" },
  { href: "/bibliotheque", label: "Ma bibliothèque" },
  { href: "/admin", label: "Espace vendeur" },
] as const;

const LEGAL_LINKS = [
  { href: "/questions-frequentes", label: "Questions fréquentes" },
  { href: "/a-propos", label: "À propos" },
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/cgv", label: "CGV" },
  { href: "/confidentialite", label: "Confidentialité" },
] as const;

function LinkColumn({ title, links }: { title: string; links: readonly { href: string; label: string }[] }) {
  return (
    <nav aria-label={title}>
      <p className="font-semibold text-ivoire">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-ivoire/75 underline-offset-4 hover:text-ivoire hover:underline">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-vert text-sm text-ivoire">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:px-8 md:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <Logo tone="clair" />
          <p className="mt-5 max-w-xs font-heading text-xl leading-snug text-ivoire/90">{brand.tagline}</p>
        </div>
        <LinkColumn title="La boutique" links={SHOP_LINKS} />
        <LinkColumn title="Informations" links={LEGAL_LINKS} />
      </div>
      <div className="border-t border-ivoire/15">
        <p className="mx-auto max-w-7xl px-4 py-5 text-ivoire/65 sm:px-6 lg:px-8">
          {/* Le domaine écrit en toutes lettres : une recherche du domaine retrouve le site. */}
          <span className="font-semibold text-ivoire">{new URL(siteUrl("/")).host}</span>. Paiement sécurisé par Stripe. Tes
          ebooks restent téléchargeables depuis le lien reçu par e-mail.
        </p>
      </div>
    </footer>
  );
}
