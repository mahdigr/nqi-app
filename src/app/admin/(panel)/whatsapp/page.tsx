import type { WhatsAppRecipient } from "@/generated/prisma/client";
import type { WhatsAppRole } from "@/generated/prisma/client";
import { AlertTriangle, CheckCircle2, MessageCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { saveRecipient } from "@/app/actions/admin-catalog";
import { WHATSAPP_ROLE_LABELS } from "@/lib/labels";
import { WHATSAPP_TEMPLATE_DOCS, isWhatsAppEnvConfigured, whatsAppEnv } from "@/lib/whatsapp";
import { AdminForm } from "@/components/admin/AdminForm";
import { AdminHint, AdminPageHeader, AdminSection } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "WhatsApp" };

const ROLES: WhatsAppRole[] = ["CUISINE", "LIVREUR", "GERANT"];

function RecipientForm({
  role,
  recipient,
}: {
  role: WhatsAppRole;
  recipient: WhatsAppRecipient | null;
}) {
  const p = `wa-${role}`;
  return (
    <AdminForm action={saveRecipient} submitLabel="Enregistrer ce destinataire">
      <input type="hidden" name="role" value={role} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor={`${p}-label`}>
            Libellé (pour l&apos;équipe)
          </label>
          <input
            id={`${p}-label`}
            name="label"
            required
            maxLength={60}
            defaultValue={recipient?.label ?? WHATSAPP_ROLE_LABELS[role]}
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label" htmlFor={`${p}-phone`}>
            Numéro WhatsApp (format marocain)
          </label>
          <input
            id={`${p}-phone`}
            name="phone"
            type="tel"
            required
            maxLength={30}
            defaultValue={recipient?.phone ?? ""}
            placeholder="06 12 34 56 78"
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label" htmlFor={`${p}-tpl`}>
            Nom du modèle approuvé par Meta
          </label>
          <input
            id={`${p}-tpl`}
            name="templateName"
            required
            maxLength={80}
            pattern="[a-z0-9_]+"
            defaultValue={recipient?.templateName ?? ""}
            placeholder="Ex. nqi_cuisine"
            className="field-input font-mono"
          />
          <p className="mt-1 text-[0.7rem] text-forest/50">
            Minuscules, chiffres et tirets bas uniquement — exactement le nom affiché dans Meta
            Business Manager.
          </p>
        </div>
        <div>
          <label className="field-label" htmlFor={`${p}-lang`}>
            Code langue du modèle
          </label>
          <input
            id={`${p}-lang`}
            name="language"
            required
            maxLength={10}
            defaultValue={recipient?.language ?? "fr"}
            placeholder="fr"
            className="field-input font-mono"
          />
          <p className="mt-1 text-[0.7rem] text-forest/50">
            En général <code>fr</code> (ou <code>fr_MA</code> si le modèle a été approuvé en français
            du Maroc).
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold text-forest sm:col-span-2">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={recipient ? recipient.isActive : true}
            className="h-4 w-4 accent-forest"
          />
          Envoyer le message à ce destinataire pour chaque nouvelle commande
        </label>
      </div>
    </AdminForm>
  );
}

export default async function AdminWhatsAppPage() {
  const recipients = await prisma.whatsAppRecipient.findMany();
  const byRole = new Map(recipients.map((r) => [r.role, r]));
  const env = whatsAppEnv();
  const configured = isWhatsAppEnvConfigured(env);

  return (
    <>
      <AdminPageHeader
        title="WhatsApp"
        description="Après chaque commande, l'application envoie automatiquement 3 modèles WhatsApp approuvés : un à la cuisine, un au livreur et un au gérant."
      />

      <div className="space-y-5">
        <AdminSection title="État de la connexion à l'API WhatsApp">
          <div
            className={
              configured
                ? "flex items-start gap-2.5 rounded-2xl bg-emerald-50 px-4 py-3.5 text-sm text-emerald-900"
                : "flex items-start gap-2.5 rounded-2xl bg-amber-50 px-4 py-3.5 text-sm text-amber-900"
            }
          >
            {configured ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            )}
            <div>
              {configured ? (
                <p>
                  <strong>Clés API présentes.</strong> Les notifications partent automatiquement via
                  WhatsApp Cloud API (version {env.apiVersion}). Un échec d&apos;envoi n&apos;annule
                  jamais la commande : il est enregistré et relançable depuis la fiche de la commande.
                </p>
              ) : (
                <p>
                  <strong>Mode « non configuré ».</strong> Les commandes sont enregistrées
                  normalement et les 3 messages sont conservés avec le statut « Non configuré ».
                  Dès que les clés API seront ajoutées dans le fichier <code>.env</code> du serveur,
                  chaque message pourra être relancé depuis la fiche de la commande (bouton
                  « Relancer l&apos;envoi »).
                </p>
              )}
            </div>
          </div>

          <dl className="mt-4 grid gap-2.5 text-sm sm:grid-cols-3">
            <div className="rounded-2xl border border-forest/10 bg-white px-4 py-3">
              <dt className="text-xs font-bold uppercase tracking-wider text-forest/45">
                WHATSAPP_ACCESS_TOKEN
              </dt>
              <dd className={`mt-1 font-extrabold ${env.token ? "text-emerald-700" : "text-amber-700"}`}>
                {env.token ? "Renseigné" : "Absent du .env"}
              </dd>
            </div>
            <div className="rounded-2xl border border-forest/10 bg-white px-4 py-3">
              <dt className="text-xs font-bold uppercase tracking-wider text-forest/45">
                WHATSAPP_PHONE_NUMBER_ID
              </dt>
              <dd
                className={`mt-1 font-extrabold ${env.phoneNumberId ? "text-emerald-700" : "text-amber-700"}`}
              >
                {env.phoneNumberId ? "Renseigné" : "Absent du .env"}
              </dd>
            </div>
            <div className="rounded-2xl border border-forest/10 bg-white px-4 py-3">
              <dt className="text-xs font-bold uppercase tracking-wider text-forest/45">
                WHATSAPP_API_VERSION
              </dt>
              <dd className="mt-1 font-extrabold text-forest">{env.apiVersion}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-forest/55">
            Les clés API ne se saisissent pas ici pour des raisons de sécurité : elles sont stockées
            uniquement dans les variables d&apos;environnement du serveur (<code>.env</code> en local
            ou variables Docker sur le VPS), puis il faut redémarrer l&apos;application.
          </p>
        </AdminSection>

        <AdminHint>
          <strong>Numéros et modèles :</strong> renseigne ci-dessous le numéro WhatsApp de la
          cuisine, du livreur et du gérant, ainsi que le nom exact des 3 modèles approuvés par Meta.
          Les numéros enregistrés au départ sont ceux de l&apos;équipe NQI (cuisine, livreur,
          gérant) : tu peux les modifier à tout moment ici. Les variables d&apos;un modèle ne
          contiennent jamais de retour à la ligne (ils sont remplacés par des espaces).
        </AdminHint>

        {ROLES.map((role) => {
          const recipient = byRole.get(role) ?? null;
          const doc = WHATSAPP_TEMPLATE_DOCS[role];
          const n = doc.variables.length;
          return (
            <AdminSection
              key={role}
              title={`${WHATSAPP_ROLE_LABELS[role]} — ${recipient?.label ?? ""}`.trim()}
              description={
                role === "CUISINE"
                  ? "Reçoit la composition détaillée de chaque commande pour préparer les repas."
                  : role === "LIVREUR"
                    ? "Reçoit l'adresse, le créneau et le montant (à encaisser à la livraison, ou payé à l'avance pour une offre)."
                    : "Reçoit une copie complète de la commande pour le suivi."
              }
            >
              <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
                <div>
                  <RecipientForm role={role} recipient={recipient} />
                </div>
                <div className="rounded-2xl bg-cream px-4 py-4">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-forest">
                    <MessageCircle className="h-4 w-4 text-olive" />
                    Modèle à créer dans Meta Business Manager
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-forest/65">
                    Crée un modèle de catégorie <strong>Utilitaire</strong>, en français, avec{" "}
                    <strong>{n} variables</strong> dans le corps du message. L&apos;ordre des
                    variables doit être exactement celui-ci :
                  </p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-forest/75">
                    {doc.variables.map((v, i) => (
                      <li key={v}>
                        <code className="rounded bg-white px-1 font-mono font-bold text-forest">
                          {"{{" + (i + 1) + "}}"}
                        </code>{" "}
                        {v}
                      </li>
                    ))}
                  </ol>
                  <p className="mt-3 text-[0.7rem] font-bold uppercase tracking-wider text-forest/45">
                    Exemple de texte du modèle
                  </p>
                  <p className="mt-1 rounded-xl bg-white px-3 py-2.5 text-xs leading-relaxed text-forest/75">
                    {doc.sample}
                  </p>
                </div>
              </div>
            </AdminSection>
          );
        })}

        <AdminSection title="Mise en place pas à pas">
          <ol className="list-decimal space-y-2 pl-5 text-sm text-forest/70">
            <li>
              Créez un compte <strong>Meta Business</strong> et un compte <strong>WhatsApp Business</strong>{" "}
              avec un numéro dédié à NQI (pas encore utilisé sur l&apos;application WhatsApp classique).
            </li>
            <li>
              Dans <strong>WhatsApp Manager → Modèles de messages</strong>, créez les 3 modèles{" "}
              <code>nqi_cuisine</code>, <code>nqi_livreur</code> et <code>nqi_gerant</code> (ou les
              noms de votre choix) en respectant l&apos;ordre des variables indiqué ci-dessus, puis
              attendez leur approbation.
            </li>
            <li>
              Dans <strong>Meta for Developers → votre application → WhatsApp → Configuration de
              l&apos;API</strong>, récupérez l&apos;<em>identifiant du numéro de téléphone</em> et
              générez un <em>jeton d&apos;accès permanent</em> (utilisateur système).
            </li>
            <li>
              Ajoutez dans le fichier <code>.env</code> du serveur :{" "}
              <code>WHATSAPP_ACCESS_TOKEN=…</code> et <code>WHATSAPP_PHONE_NUMBER_ID=…</code>, puis
              redémarrez l&apos;application.
            </li>
            <li>
              Renseignez ci-dessus les vrais numéros et les noms de modèles, passez une commande
              test, puis vérifiez les statuts dans la fiche de la commande. En cas d&apos;échec,
              utilisez « Relancer l&apos;envoi ».
            </li>
          </ol>
        </AdminSection>
      </div>
    </>
  );
}
