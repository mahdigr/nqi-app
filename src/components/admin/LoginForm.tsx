"use client";

import { useActionState } from "react";
import { AlertCircle, Loader2, LogIn } from "lucide-react";
import { loginAction } from "@/app/actions/auth";

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, formAction, pending] = useActionState(loginAction, null);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      {state && !state.ok && state.error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </p>
      )}
      <div>
        <label className="field-label" htmlFor="login-email">
          Adresse e-mail
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          required
          autoComplete="username"
          autoFocus
          className="field-input"
          placeholder="admin@nqi.ma"
        />
      </div>
      <div>
        <label className="field-label" htmlFor="login-password">
          Mot de passe
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="field-input"
          placeholder="••••••••"
        />
      </div>
      <button type="submit" disabled={pending} className="btn-primary w-full py-3 text-base">
        {pending ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" /> Connexion…
          </>
        ) : (
          <>
            <LogIn className="h-5 w-5" /> Se connecter
          </>
        )}
      </button>
    </form>
  );
}
