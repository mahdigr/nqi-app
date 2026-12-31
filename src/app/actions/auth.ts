"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/db";
import { loginSchema, passwordChangeSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/admin-forms";
import { requireAdmin } from "@/server/auth";

/** Connexion du gérant (e-mail + mot de passe). */
export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Champs invalides." };
  }

  const cb = formData.get("callbackUrl");
  const redirectTo =
    typeof cb === "string" && cb.startsWith("/admin") && !cb.startsWith("/admin/login")
      ? cb
      : "/admin";

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo,
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return {
        ok: false,
        error:
          e.type === "CredentialsSignin"
            ? "E-mail ou mot de passe incorrect."
            : "Connexion impossible pour le moment. Réessaie.",
      };
    }
    // Redirection Next.js (NEXT_REDIRECT) : doit être propagée.
    throw e;
  }
  // Si signIn n'a pas déjà redirigé, on le fait ici.
  redirect(redirectTo);
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/admin/login" });
}

/** Change le mot de passe du compte connecté. */
export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireAdmin();
  const parsed = passwordChangeSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Champs invalides." };
  }
  const account = await prisma.user.findUnique({ where: { id: user.id } });
  if (!account) return { ok: false, error: "Compte introuvable." };
  const ok = await bcrypt.compare(parsed.data.currentPassword, account.passwordHash);
  if (!ok) return { ok: false, error: "Mot de passe actuel incorrect." };
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 12) },
  });
  return { ok: true, success: "Mot de passe modifié. Utilise-le à ta prochaine connexion." };
}
