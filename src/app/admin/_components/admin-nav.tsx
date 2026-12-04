"use client";

import {
  Activity,
  ArrowLeft,
  BookOpen,
  Euro,
  Globe,
  LayoutGrid,
  Link2,
  LogOut,
  Menu,
  MessageSquareText,
  ScrollText,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/(boutique)/connexion/actions";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Vue d'ensemble", icon: LayoutGrid, scope: "tous" },
  { href: "/admin/ebooks", label: "Ebooks", icon: BookOpen, scope: "vendeur" },
  { href: "/admin/avis", label: "Avis des lecteurs", icon: MessageSquareText, scope: "tous" },
  { href: "/admin/utilisateurs", label: "Utilisateurs", icon: Users, scope: "admin" },
  { href: "/admin/revenus", label: "Revenus et paiements", icon: Euro, scope: "tous" },
  { href: "/admin/ia", label: "Intelligence artificielle", icon: Sparkles, scope: "vendeur" },
  { href: "/admin/provenance", label: "Provenance", icon: Globe, scope: "tous" },
  { href: "/admin/liens", label: "Liens courts", icon: Link2, scope: "vendeur" },
  { href: "/admin/systeme", label: "État du système", icon: Activity, scope: "admin" },
  { href: "/admin/journal", label: "Journal", icon: ScrollText, scope: "tous" },
  { href: "/admin/profil", label: "Profil", icon: User, scope: "vendeur" },
] as const;

export type NavAccess = { isPlatformAdmin: boolean; isSeller: boolean; email: string | null };

function NavLinks({ access, onNavigate }: { access: NavAccess; onNavigate?: () => void }) {
  const pathname = usePathname();
  const items = ITEMS.filter(
    (item) =>
      item.scope === "tous" ||
      (item.scope === "admin" && access.isPlatformAdmin) ||
      (item.scope === "vendeur" && access.isSeller),
  );

  return (
    <nav aria-label="Administration" className="flex flex-1 flex-col">
      <ul className="space-y-1">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] text-encre/80 hover:bg-secondary hover:text-encre",
                  active && "bg-peche-pale font-semibold text-vert hover:bg-peche-pale hover:text-vert",
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto border-t border-encre/10 pt-4">
        {access.email ? <p className="truncate px-3 pb-3 text-xs text-muted-foreground">{access.email}</p> : null}
        <Link href="/" onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] text-encre/80 hover:bg-secondary hover:text-encre">
          <ArrowLeft className="size-5" aria-hidden="true" />
          Retour au site
        </Link>
        <form action={signOut}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[0.95rem] text-encre/80 hover:bg-secondary hover:text-encre">
            <LogOut className="size-5" aria-hidden="true" />
            Se déconnecter
          </button>
        </form>
      </div>
    </nav>
  );
}

function Title() {
  return (
    <p className="flex items-center gap-2.5 px-3 font-heading text-2xl font-semibold text-encre">
      <ShieldCheck className="size-7 text-vert" aria-hidden="true" />
      Administration
    </p>
  );
}

/** Menu latéral fixe sur ordinateur, tiroir sur téléphone. */
export function AdminNav({ access }: { access: NavAccess }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col gap-8 overflow-y-auto border-r border-encre/10 bg-papier px-4 py-6 lg:flex">
        <Title />
        <NavLinks access={access} />
      </aside>

      <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-encre/10 bg-papier/95 px-4 backdrop-blur lg:hidden">
        <p className="flex items-center gap-2 font-heading text-xl font-semibold">
          <ShieldCheck className="size-6 text-vert" aria-hidden="true" />
          Administration
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir le menu"
          aria-expanded={open}
          className="flex size-11 items-center justify-center rounded-xl hover:bg-secondary"
        >
          <Menu className="size-6" aria-hidden="true" />
        </button>
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu d'administration">
          <button type="button" aria-label="Fermer le menu" className="absolute inset-0 bg-encre/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[85%] max-w-xs flex-col gap-8 overflow-y-auto bg-papier px-4 py-6 shadow-xl motion-safe:animate-in motion-safe:slide-in-from-left motion-safe:duration-200">
            <div className="flex items-center justify-between">
              <Title />
              <button type="button" onClick={() => setOpen(false)} aria-label="Fermer le menu" className="flex size-10 items-center justify-center rounded-xl hover:bg-secondary">
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <NavLinks access={access} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </>
  );
}
