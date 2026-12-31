"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import type { ActionState } from "@/lib/admin-forms";
import { cn } from "@/lib/utils";

type AdminFormProps = {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  submitLabel?: string;
  resetOnSuccess?: boolean;
  className?: string;
  submitClassName?: string;
};

/**
 * Formulaire d'admin générique : affiche les erreurs / confirmations renvoyées
 * par l'action serveur et désactive le bouton pendant l'enregistrement.
 */
export function AdminForm({
  action,
  children,
  submitLabel = "Enregistrer",
  resetOnSuccess = false,
  className,
  submitClassName,
}: AdminFormProps) {
  const [state, formAction, pending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const wasOk = useRef(false);

  useEffect(() => {
    if (state?.ok && resetOnSuccess && !wasOk.current) {
      formRef.current?.reset();
    }
    wasOk.current = Boolean(state?.ok);
  }, [state, resetOnSuccess]);

  return (
    <form ref={formRef} action={formAction} className={className}>
      {children}
      {state && !state.ok && state.error && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800"
        >
          {state.error}
        </p>
      )}
      {state?.ok && state.success && (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800"
        >
          {state.success}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className={cn("btn-dark mt-4 px-5 py-2.5 text-sm", submitClassName)}
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitLabel}
      </button>
    </form>
  );
}
