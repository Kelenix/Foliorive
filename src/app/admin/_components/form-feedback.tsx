import { type FormEvent, startTransition } from "react";
import type { ActionState } from "../actions";

/**
 * Envoie le formulaire sans le vider. Sinon React remet les champs à zéro après chaque envoi,
 * et une erreur ferait perdre tout ce qui vient d'être saisi.
 */
export function keepValuesOnSubmit(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => action(formData));
  };
}

/** Message global d'un formulaire, annoncé aux lecteurs d'écran. */
export function FormMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={
        state.status === "error"
          ? "rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
          : "rounded-lg bg-primary/10 px-4 py-3 text-sm text-vert"
      }
    >
      {state.message}
    </p>
  );
}

export function FieldError({ state, name }: { state: ActionState; name: string }) {
  const message = state.fieldErrors?.[name];
  return message ? (
    <p id={`${name}-error`} className="text-sm text-destructive">
      {message}
    </p>
  ) : null;
}

export const initialActionState: ActionState = { status: "idle" };
