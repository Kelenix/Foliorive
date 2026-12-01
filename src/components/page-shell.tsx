import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Conteneur de page centré, avec les marges de la charte. */
export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 py-10 sm:px-6", className)}>{children}</div>;
}

/** Bloc de message (vide, erreur, attente), centré et lisible sur téléphone. */
export function Notice({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card px-6 py-10 text-center">
      <h1 className="text-2xl sm:text-3xl">{title}</h1>
      {children ? <div className="mt-3 space-y-2 text-muted-foreground">{children}</div> : null}
      {action ? <div className="mt-6 flex flex-col items-center gap-3">{action}</div> : null}
    </div>
  );
}
