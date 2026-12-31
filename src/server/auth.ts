import { redirect } from "next/navigation";
import { auth } from "@/auth";

export type AdminSessionUser = {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "STAFF";
};

/** Garde des pages et des actions serveur : redirige vers la connexion si non authentifié. */
export async function requireAdmin(): Promise<AdminSessionUser> {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) redirect("/admin/login");
  return {
    id: user.id,
    email: user.email ?? "",
    name: user.name ?? user.email ?? "Gérant",
    role: user.role ?? "ADMIN",
  };
}
