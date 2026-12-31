import Link from "next/link";
import { AlertTriangle, CheckCircle2, MessageCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { saveSettings } from "@/app/actions/admin-catalog";
import { centsToDhInput } from "@/lib/money";
import { isWhatsAppEnvConfigured } from "@/lib/whatsapp";
import { AdminForm } from "@/components/admin/AdminForm";
import { AdminHint, AdminPageHeader, AdminSection } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Réglages" };

function Fieldset({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="border-t border-forest/10 pt-5 first:border-t-0 first:pt-0">
      <legend className="sr-only">{title}</legend>
      <h3 className="text-sm font-extrabold uppercase tracking-wider text-olive">{title}</h3>
      {description && <p className="mt-1 text-sm text-forest/60">{description}</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export default async function AdminReglagesPage() {
  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  if (!settings) {
    return (
      <AdminSection title="Réglages absents">
        <p className="text-sm text-forest/70">
          La base n&apos;est pas initialisée. Lance <code>npm run db:seed</code> puis recharge la page.
        </p>
      </AdminSection>
    );
  }
  const waConfigured = isWhatsAppEnvConfigured();

  return (
    <>
      <AdminPageHeader
        title="Réglages"
        description="Les règles générales du site : prix de base, suppléments autorisés, heures limites, ouverture des commandes et coordonnées publiques."
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <AdminSection>
          <AdminForm action={saveSettings} submitLabel="Enregistrer les réglages">
            <div className="space-y-7">
              <Fieldset
                title="Prix et personnalisation"
                description="Le prix de base correspond à un plat avec une protéine sans supplément de prix, un accompagnement et des légumes."
              >
                <div>
                  <label className="field-label" htmlFor="s-base">
                    Prix de base d&apos;un plat (DH)
                  </label>
                  <input
                    id="s-base"
                    name="basePrice"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    required
                    defaultValue={centsToDhInput(settings.basePriceCents)}
                    className="field-input"
                  />
                  <p className="mt-1 text-[0.7rem] text-forest/50">
                    Actuellement : {centsToDhInput(settings.basePriceCents)} DH. Les suppléments de
                    prix (bœuf, etc.) et le prix des suppléments s&apos;ajoutent à ce montant.
                  </p>
                </div>
                <div>
                  <label className="field-label" htmlFor="s-maxsupp">
                    Nombre maximum de suppléments par plat
                  </label>
                  <input
                    id="s-maxsupp"
                    name="maxSupplements"
                    type="number"
                    min="0"
                    max="10"
                    required
                    defaultValue={settings.maxSupplements}
                    className="field-input"
                  />
                  <p className="mt-1 text-[0.7rem] text-forest/50">
                    Entre 0 et 10. Une quantité compte pour un supplément (ex. 2 × supplément poulet
                    = 2).
                  </p>
                </div>
              </Fieldset>

              <Fieldset
                title="Heures limites de commande"
                description="Heures de Casablanca. Elles s'appliquent aux commandes passées sur le site ; les commandes manuelles de l'équipe ne sont pas bloquées."
              >
                <div>
                  <label className="field-label" htmlFor="s-midi">
                    Livraison MIDI — limite la veille à
                  </label>
                  <input
                    id="s-midi"
                    name="cutoffMidi"
                    type="time"
                    required
                    defaultValue={settings.cutoffMidi}
                    className="field-input"
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="s-soir">
                    Livraison SOIR — limite le jour même à
                  </label>
                  <input
                    id="s-soir"
                    name="cutoffSoir"
                    type="time"
                    required
                    defaultValue={settings.cutoffSoir}
                    className="field-input"
                  />
                </div>
              </Fieldset>

              <Fieldset
                title="Ouverture des commandes"
                description="Décoche pour fermer temporairement les commandes en ligne (le site reste consultable et les boutons de commande sont bloqués avec un message)."
              >
                <label className="flex items-start gap-2.5 rounded-2xl border border-forest/10 bg-cream px-4 py-3 text-sm font-semibold text-forest sm:col-span-2">
                  <input
                    type="checkbox"
                    name="acceptingOrders"
                    defaultChecked={settings.acceptingOrders}
                    className="mt-0.5 h-4 w-4 accent-forest"
                  />
                  <span>
                    J&apos;accepte les commandes en ligne
                    <span className="block text-xs font-normal text-forest/55">
                      {settings.acceptingOrders
                        ? "Actuellement : les clients peuvent valider leur panier."
                        : "Actuellement : les commandes en ligne sont fermées."}{" "}
                      Les commandes manuelles restent possibles dans tous les cas.
                    </span>
                  </span>
                </label>
              </Fieldset>

              <Fieldset
                title="Contacts publics"
                description="Affichés sur le site (en-tête, pied de page, boutons WhatsApp et Instagram)."
              >
                <div>
                  <label className="field-label" htmlFor="s-wa">
                    Numéro WhatsApp public
                  </label>
                  <input
                    id="s-wa"
                    name="whatsappPublic"
                    type="tel"
                    maxLength={30}
                    defaultValue={settings.whatsappPublic ?? ""}
                    placeholder="07 22 45 53 54"
                    className="field-input"
                  />
                  <p className="mt-1 text-[0.7rem] text-forest/50">
                    Format marocain : 06…, 07… ou 05… (espaces acceptés).
                  </p>
                </div>
                <div>
                  <label className="field-label" htmlFor="s-ig">
                    Compte Instagram
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-forest/50">@</span>
                    <input
                      id="s-ig"
                      name="instagramHandle"
                      maxLength={80}
                      defaultValue={(settings.instagramHandle ?? "").replace(/^@+/, "")}
                      placeholder="nqi.mealprep"
                      className="field-input"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor="s-delivery-note">
                    Mention livraison (affiche sous la liste des zones)
                  </label>
                  <input
                    id="s-delivery-note"
                    name="deliveryNote"
                    maxLength={200}
                    defaultValue={settings.deliveryNote ?? ""}
                    placeholder="Au-delà de 9 km : nous contacter"
                    className="field-input"
                  />
                </div>
              </Fieldset>
            </div>
          </AdminForm>
        </AdminSection>

        <div className="space-y-5">
          <AdminSection title="Infos système">
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-forest/55">Devise</dt>
                <dd className="font-bold text-forest">{settings.currency} (dirham)</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-forest/55">Fuseau horaire</dt>
                <dd className="font-bold text-forest">Africa/Casablanca</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-forest/55">Paiement</dt>
                <dd className="font-bold text-forest">À la livraison uniquement</dd>
              </div>
            </dl>
            <AdminHint>
              Les prix sont stockés en centimes (1 DH = 100 centimes) pour éviter toute erreur
              d&apos;arrondi. Les montants sont recalculés côté serveur à chaque commande.
            </AdminHint>
          </AdminSection>

          <AdminSection title="Notifications WhatsApp">
            {waConfigured ? (
              <p className="flex items-start gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                Clés API présentes : les notifications partent automatiquement.
              </p>
            ) : (
              <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Clés API absentes (mode « non configuré ») : les commandes sont enregistrées
                normalement et les messages pourront être relancés.
              </p>
            )}
            <Link href="/admin/whatsapp" className="btn-ghost mt-3">
              <MessageCircle className="h-3.5 w-3.5" /> Configurer WhatsApp
            </Link>
          </AdminSection>
        </div>
      </div>
    </>
  );
}
