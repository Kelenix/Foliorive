"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { detectInAppBrowser, IN_APP_BROWSER_NAMES } from "@/lib/in-app-browser";
import { type CodeState, requestCode, signInWithGoogle, verifyCode } from "./actions";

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

/** Dans TikTok ou Instagram, Google refuse la connexion : le code par e-mail, lui, fonctionne. */
function InAppNotice({ appName }: { appName: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div role="note" className="rounded-2xl bg-peche-pale p-4 text-sm">
      <p className="font-semibold text-encre">Google ne fonctionne pas dans l&apos;application {appName}.</p>
      <p className="mt-1 text-muted-foreground">
        Connecte-toi avec ton e-mail ci-dessous, ou ouvre cette page dans ton navigateur (menu en haut ou en bas de l&apos;écran,
        « Ouvrir dans le navigateur »).
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-3"
        onClick={async () => {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
        }}
      >
        {copied ? "Lien copié" : "Copier le lien de la page"}
      </Button>
    </div>
  );
}

const emptyState: CodeState = { step: "email", email: "" };

function EmailCode({ next, devMailbox, onChangeEmail }: { next: string; devMailbox: string | null; onChangeEmail: () => void }) {
  const [sent, sendAction, sending] = useActionState(requestCode, emptyState);
  const [checked, checkAction, checking] = useActionState(verifyCode, { step: "code", email: "" } as CodeState);

  if (sent.step === "code") {
    return (
      <div className="space-y-4">
        <form action={checkAction} className="space-y-3" noValidate>
          <input type="hidden" name="email" value={sent.email} />
          <input type="hidden" name="next" value={next} />
          <p role="status" className="text-sm text-vert">
            {sent.message}
          </p>
          <div className="space-y-2">
            <Label htmlFor="token">Code à 6 chiffres</Label>
            <Input
              id="token"
              name="token"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              autoFocus
              aria-invalid={Boolean(checked.error)}
              aria-describedby={checked.error ? "token-error" : undefined}
              className="h-12 text-center font-heading text-2xl tracking-[0.5em]"
            />
            {checked.error ? (
              <p id="token-error" role="alert" className="text-sm text-destructive">
                {checked.error}
              </p>
            ) : null}
          </div>
          <Button type="submit" size="lg" className="w-full rounded-xl" disabled={checking}>
            {checking ? "Vérification…" : "Se connecter"}
          </Button>
        </form>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <form action={sendAction}>
            <input type="hidden" name="email" value={sent.email} />
            <button type="submit" disabled={sending} className="font-semibold text-vert underline-offset-4 hover:underline disabled:opacity-50">
              {sending ? "Envoi…" : "Renvoyer le code"}
            </button>
          </form>
          <button type="button" onClick={onChangeEmail} className="text-muted-foreground underline-offset-4 hover:underline">
            Changer d&apos;adresse
          </button>
        </div>
        {devMailbox ? (
          <p className="rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground">
            Sur ton ordinateur, les e-mails arrivent dans Mailpit :{" "}
            <a href={devMailbox} target="_blank" rel="noreferrer" className="font-semibold text-vert underline">
              {devMailbox}
            </a>
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form action={sendAction} className="space-y-3" noValidate>
      <div className="space-y-2">
        <Label htmlFor="email">Adresse e-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="prenom@exemple.fr"
          defaultValue={sent.email}
          aria-invalid={Boolean(sent.error)}
          aria-describedby={sent.error ? "email-error" : undefined}
        />
        {sent.error ? (
          <p id="email-error" role="alert" className="text-sm text-destructive">
            {sent.error}
          </p>
        ) : null}
      </div>
      <Button type="submit" size="lg" className="w-full rounded-xl" disabled={sending}>
        {sending ? "Envoi du code…" : "Recevoir un code"}
      </Button>
    </form>
  );
}

export function LoginForm({ next, devMailbox, googleEnabled }: { next: string; devMailbox: string | null; googleEnabled: boolean }) {
  const inApp = useInAppBrowser();
  const [attempt, setAttempt] = useState(0);

  return (
    <div className="space-y-5">
      {!googleEnabled ? null : inApp ? (
        <InAppNotice appName={IN_APP_BROWSER_NAMES[inApp]} />
      ) : (
        <form action={signInWithGoogle}>
          <input type="hidden" name="next" value={next} />
          <Button type="submit" size="lg" variant="outline" className="w-full rounded-xl bg-papier">
            <GoogleMark />
            Continuer avec Google
          </Button>
        </form>
      )}
      {googleEnabled ? (
        <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden="true">
          <span className="h-px flex-1 bg-encre/10" />
          ou
          <span className="h-px flex-1 bg-encre/10" />
        </div>
      ) : null}
      <EmailCode key={attempt} next={next} devMailbox={devMailbox} onChangeEmail={() => setAttempt((value) => value + 1)} />
    </div>
  );
}
