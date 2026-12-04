"use client";

import { ArrowLeft, LogOut, User } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { signOut } from "@/app/(boutique)/connexion/actions";

const ITEM =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[0.95rem] text-encre/80 hover:bg-secondary hover:text-encre";

/** Rond du compte en haut à droite : l'adresse, le retour au site et la déconnexion. */
export function AccountMenu({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Mon compte"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className="flex size-10 items-center justify-center rounded-full bg-vert font-heading text-lg font-semibold text-ivoire transition-shadow hover:ring-4 hover:ring-vert/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
      >
        {email ? email[0].toUpperCase() : <User className="size-5" aria-hidden="true" />}
      </button>

      {open ? (
        <div
          id={menuId}
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl bg-papier p-2 shadow-lg ring-1 ring-encre/10 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-150"
        >
          {email ? <p className="truncate px-3 pb-2 pt-1 text-sm text-muted-foreground">{email}</p> : null}
          <Link href="/" onClick={() => setOpen(false)} className={ITEM}>
            <ArrowLeft className="size-5" aria-hidden="true" />
            Retour au site
          </Link>
          <form action={signOut}>
            <button type="submit" className={ITEM}>
              <LogOut className="size-5" aria-hidden="true" />
              Se déconnecter
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
