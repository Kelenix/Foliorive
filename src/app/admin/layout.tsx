import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: { default: "Espace vendeur", template: "%s · Espace vendeur" },
  robots: { index: false, follow: false },
};

const LINKS = [
  { href: "/admin", label: "Mes ebooks" },
  { href: "/admin/ventes", label: "Ventes" },
  { href: "/admin/profil", label: "Profil" },
] as const;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <nav aria-label="Espace vendeur" className="mb-8 flex gap-1 overflow-x-auto border-b border-border pb-3">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-encre hover:bg-secondary"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
