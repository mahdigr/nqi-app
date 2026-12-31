import { ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/server/auth";
import { prisma } from "@/lib/db";
import { changePasswordAction } from "@/app/actions/auth";
import { AdminForm } from "@/components/admin/AdminForm";
import { AdminHint, AdminPageHeader, AdminSection } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Mon compte" };

export default async function AdminComptePage() {
  const user = await requireAdmin();
  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: { email: true, name: true, role: true, createdAt: true },
  });

  const created = account?.createdAt
    ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Africa/Casablanca" }).format(
        account.createdAt,
      )
    : "—";

  return (
    <>
      <AdminPageHeader
        title="Mon compte"
        description="Tes informations de connexion à l'espace gérant et le changement de mot de passe."
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <AdminSection
          title="Changer mon mot de passe"
          description="Choisis un mot de passe d'au moins 8 caractères, différent de celui reçu à l'installation."
        >
          <AdminForm action={changePasswordAction} submitLabel="Modifier mon mot de passe" resetOnSuccess>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="cp-current">
                  Mot de passe actuel
                </label>
                <input
                  id="cp-current"
                  name="currentPassword"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label" htmlFor="cp-new">
                  Nouveau mot de passe
                </label>
                <input
                  id="cp-new"
                  name="newPassword"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="field-input"
                />
                <p className="mt-1 text-[0.7rem] text-forest/50">8 caractères minimum.</p>
              </div>
              <div>
                <label className="field-label" htmlFor="cp-confirm">
                  Confirme le nouveau mot de passe
                </label>
                <input
                  id="cp-confirm"
                  name="confirmPassword"
                  type="password"
                  required
                  autoComplete="new-password"
                  className="field-input"
                />
              </div>
            </div>
          </AdminForm>
        </AdminSection>

        <div className="space-y-5">
          <AdminSection title="Compte connecté">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-olive-50 text-forest">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-extrabold text-forest">{account?.name ?? user.name}</p>
                <p className="break-all text-forest/65">{account?.email ?? user.email}</p>
                <p className="mt-1 inline-flex rounded-full bg-forest px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-cream">
                  {account?.role === "STAFF" ? "Équipe" : "Administrateur"}
                </p>
                <p className="mt-2 text-xs text-forest/50">Compte créé le {created}.</p>
              </div>
            </div>
          </AdminSection>

          <AdminHint tone="warn">
            Les comptes sont stockés avec un mot de passe chiffré (bcrypt). Si tu as oublié ton mot
            de passe, un développeur peut en créer un nouveau en relançant la commande de création de
            compte avec un autre e-mail dans <code>.env</code>, ou en modifiant la base.
          </AdminHint>
        </div>
      </div>
    </>
  );
}
