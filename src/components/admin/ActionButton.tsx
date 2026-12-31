"use client";

import { useActionState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import type { ActionState } from "@/lib/admin-forms";
import { cn } from "@/lib/utils";

type Props = {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  hidden?: Record<string, string>;
  variant?: "ghost" | "danger" | "primary";
  confirmText?: string;
  className?: string;
};

/** Bouton d'action autonome (archiver, restaurer, supprimer…) avec confirmation facultative. */
export function ActionButton({
  action,
  children,
  hidden,
  variant = "ghost",
  confirmText,
  className,
}: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const cls = variant === "danger" ? "btn-danger" : variant === "primary" ? "btn-primary px-4 py-2 text-xs" : "btn-ghost";

  return (
    <form action={formAction} className={cn("inline-flex flex-col items-start gap-1", className)}>
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button
        type="submit"
        disabled={pending}
        className={cls}
        onClick={(e) => {
          if (confirmText && !window.confirm(confirmText)) e.preventDefault();
        }}
      >
        {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {children}
      </button>
      {state && !state.ok && state.error && (
        <span role="alert" className="max-w-xs text-xs font-semibold leading-snug text-red-700">
          {state.error}
        </span>
      )}
      {state?.ok && state.success && (
        <span role="status" className="max-w-xs text-xs font-semibold leading-snug text-emerald-700">
          {state.success}
        </span>
      )}
    </form>
  );
}
