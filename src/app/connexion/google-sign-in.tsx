"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { detectInAppBrowser, IN_APP_BROWSER_NAMES } from "@/lib/in-app-browser";
import { signInWithGoogle } from "./actions";

function useInAppBrowser() {
  return useSyncExternalStore(
    () => () => {},
    () => detectInAppBrowser(navigator.userAgent),
    () => null,
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  );
}

/**
 * Bouton « Continuer avec Google ». Dans les navigateurs de TikTok, Instagram ou Facebook,
 * Google refuse la connexion : on explique comment ouvrir la page dans le vrai navigateur.
 */
export function GoogleSignIn({ next }: { next: string }) {
  const inApp = useInAppBrowser();
  const [copied, setCopied] = useState(false);

  if (inApp) {
    const appName = IN_APP_BROWSER_NAMES[inApp];
    const isAndroid = typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
    const href = typeof window !== "undefined" ? window.location.href : "";
    const chromeIntent = href
      ? `intent://${href.replace(/^https?:\/\//, "")}#Intent;scheme=https;package=com.android.chrome;end`
      : "";

    return (
      <div role="note" className="rounded-xl border border-accent bg-accent/30 p-5 text-left">
        <p className="font-semibold">Ouvre cette page dans ton navigateur pour te connecter.</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Google bloque la connexion dans l&apos;application {appName}. Touche le menu (les trois
          points, en haut ou en bas de l&apos;écran) puis « Ouvrir dans le navigateur ».
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              await navigator.clipboard.writeText(href);
              setCopied(true);
            }}
          >
            {copied ? "Lien copié" : "Copier le lien"}
          </Button>
          {isAndroid && chromeIntent ? (
            <a href={chromeIntent} className="inline-flex h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold text-vert underline underline-offset-4">
              Ouvrir dans Chrome
            </a>
          ) : null}
        </div>
        <p className="mt-4 text-sm">
          Pour acheter, pas besoin de compte : ça marche ici directement.
        </p>
      </div>
    );
  }

  return (
    <form action={signInWithGoogle}>
      <input type="hidden" name="next" value={next} />
      <Button type="submit" size="lg" variant="outline" className="w-full bg-card">
        <GoogleMark />
        Continuer avec Google
      </Button>
    </form>
  );
}
