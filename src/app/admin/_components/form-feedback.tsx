import type { ActionState } from "../actions";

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
