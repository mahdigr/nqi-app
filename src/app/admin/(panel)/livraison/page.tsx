import Link from "next/link";
import { Clock, MapPin, Trash2, Truck } from "lucide-react";
import { prisma } from "@/lib/db";
import { deleteZone, saveCutoffs, saveZone } from "@/app/actions/admin-catalog";
import { centsToDhInput, formatDh } from "@/lib/money";
import { AdminForm } from "@/components/admin/AdminForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { AddPanel, AdminHint, AdminPageHeader, AdminSection } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Livraison & horaires" };

function ZoneFields({
  zone,
  nextOrder = 1,
}: {
  zone: {
    id: string;
    name: string;
    feeCents: number;
    freeFromMeals: number | null;
    note: string | null;
    isActive: boolean;
    sortOrder: number;
  } | null;
  nextOrder?: number;
}) {
  const prefix = zone ? zone.id : "new";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="field-label" htmlFor={`z-name-${prefix}`}>
          Nom de la zone
        </label>
        <input
          id={`z-name-${prefix}`}
          name="name"
          required
          maxLength={80}
          defaultValue={zone?.name ?? ""}
          placeholder="Ex. 0 – 3 km"
          className="field-input"
        />
      </div>
      <div>
        <label className="field-label" htmlFor={`z-fee-${prefix}`}>
          Frais de livraison (DH)
        </label>
        <input
          id={`z-fee-${prefix}`}
          name="fee"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          required
          defaultValue={centsToDhInput(zone?.feeCents ?? 0)}
          placeholder="Ex. 10"
          className="field-input"
        />
      </div>
      <div>
        <label className="field-label" htmlFor={`z-free-${prefix}`}>
          Livraison offerte à partir de (repas)
        </label>
        <input
          id={`z-free-${prefix}`}
          name="freeFromMeals"
          type="number"
          min="1"
          max="99"
          defaultValue={zone?.freeFromMeals ?? ""}
          placeholder="Vide = jamais offerte sur cette zone"
          className="field-input"
        />
      </div>
      <div>
        <label className="field-label" htmlFor={`z-sort-${prefix}`}>
          Ordre d&apos;affichage
        </label>
        <input
          id={`z-sort-${prefix}`}
          name="sortOrder"
          type="number"
          min="0"
          max="999"
          defaultValue={zone?.sortOrder ?? nextOrder}
          className="field-input"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor={`z-note-${prefix}`}>
          Précision affichée (optionnel)
        </label>
        <input
          id={`z-note-${prefix}`}
          name="note"
          maxLength={160}
          defaultValue={zone?.note ?? ""}
          placeholder="Ex. Quartiers desservis, conditions…"
          className="field-input"
        />
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold text-forest sm:col-span-2">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={zone ? zone.isActive : true}
          className="h-4 w-4 accent-forest"
        />
        Proposée aux clients sur le site
      </label>
    </div>
  );
}

export default async function AdminLivraisonPage() {
  const [zones, settings, orderCounts] = await Promise.all([
    prisma.deliveryZone.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.settings.findUnique({ where: { id: 1 } }),
    prisma.order.groupBy({ by: ["zoneId"], _count: { _all: true } }),
  ]);
  if (!settings) {
    return (
      <AdminSection title="Réglages absents">
        <p className="text-sm text-forest/70">
          La base n&apos;est pas initialisée. Lance <code>npm run db:seed</code> puis recharge la page.
        </p>
      </AdminSection>
    );
  }

  const ordersByZone = new Map(orderCounts.map((c) => [c.zoneId, c._count._all]));
  const nextOrder = zones.reduce((max, z) => Math.max(max, z.sortOrder), 0) + 1;

  return (
    <>
      <AdminPageHeader
        title="Livraison & horaires"
        description="Zones desservies, frais de livraison et heures limites de commande. Les frais sont recalculés automatiquement dans le panier et à la validation."
      />

      <div className="space-y-5">
        <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
          <AdminSection
            title={`Zones de livraison (${zones.length})`}
            description="Le client choisit sa zone au moment de commander ; les frais s'ajoutent au total."
          >
            {zones.length === 0 ? (
              <p className="rounded-2xl bg-cream px-4 py-5 text-sm text-forest/60">
                Aucune zone. Ajoute au moins une zone pour que les clients puissent commander.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {zones.map((z) => {
                  const used = ordersByZone.get(z.id) ?? 0;
                  return (
                    <li key={z.id} className="rounded-2xl border border-forest/10 bg-white p-4">
                      <div className="flex flex-wrap items-start gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-olive-50 text-forest/70">
                          <MapPin className="h-5 w-5" />
                        </span>
                        <div className="min-w-[160px] flex-1">
                          <p className="text-sm font-extrabold text-forest">
                            {z.name}
                            <span className="ml-2 text-base font-black text-forest">
                              {z.feeCents === 0 ? "Offerte" : formatDh(z.feeCents)}
                            </span>
                          </p>
                          <p className="text-xs text-forest/60">
                            {z.freeFromMeals != null
                              ? `Offerte dès ${z.freeFromMeals} repas`
                              : "Jamais offerte sur cette zone"}
                            {z.note ? ` · ${z.note}` : ""}
                          </p>
                          <span className="mt-1 inline-flex flex-wrap gap-1.5">
                            {z.isActive ? (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[0.65rem] font-bold text-emerald-700">
                                Proposée sur le site
                              </span>
                            ) : (
                              <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[0.65rem] font-bold text-forest/60">
                                Masquée
                              </span>
                            )}
                            {used > 0 && (
                              <span className="rounded-full bg-olive-50 px-2 py-0.5 text-[0.65rem] font-bold text-forest-700">
                                {used} commande{used > 1 ? "s" : ""} passée{used > 1 ? "s" : ""}
                              </span>
                            )}
                          </span>
                        </div>
                        <ActionButton
                          action={deleteZone}
                          hidden={{ id: z.id }}
                          variant="danger"
                          confirmText={
                            used > 0
                              ? undefined
                              : `Supprimer la zone « ${z.name} » ?`
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Supprimer
                        </ActionButton>
                      </div>
                      {used > 0 && (
                        <p className="mt-2 text-[0.7rem] text-forest/45">
                          Des commandes utilisent cette zone : pour la retirer du site, décoche
                          « Proposée aux clients » dans « Modifier » (la suppression est bloquée pour
                          préserver l&apos;historique).
                        </p>
                      )}
                      <details className="group mt-2">
                        <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-extrabold text-orange-600 underline-offset-2 hover:underline [&::-webkit-details-marker]:hidden">
                          <span className="group-open:hidden">Modifier cette zone</span>
                          <span className="hidden group-open:inline">Fermer</span>
                        </summary>
                        <div className="mt-3 border-t border-forest/10 pt-4">
                          <AdminForm action={saveZone} submitLabel="Enregistrer les modifications">
                            <input type="hidden" name="id" value={z.id} />
                            <ZoneFields zone={z} />
                          </AdminForm>
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ul>
            )}

            <AddPanel label="Ajouter une zone">
              <AdminForm action={saveZone} submitLabel="Ajouter la zone" resetOnSuccess>
                <ZoneFields zone={null} nextOrder={nextOrder} />
              </AdminForm>
            </AddPanel>
          </AdminSection>

          <div className="space-y-5">
            <AdminSection
              title="Horaires de commande"
              description="Heures de Casablanca (Africa/Casablanca)."
            >
              <div className="mb-4 flex items-start gap-2.5 rounded-2xl bg-forest px-4 py-3.5 text-sm text-cream">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-orange" />
                <div className="space-y-1">
                  <p>
                    <strong className="text-orange">Livraison MIDI :</strong> commande jusqu&apos;à{" "}
                    <strong>{settings.cutoffMidi}</strong> la veille.
                  </p>
                  <p>
                    <strong className="text-orange">Livraison SOIR :</strong> commande jusqu&apos;à{" "}
                    <strong>{settings.cutoffSoir}</strong> le jour même.
                  </p>
                </div>
              </div>
              <AdminForm action={saveCutoffs} submitLabel="Enregistrer les horaires">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="field-label" htmlFor="cutoffMidi">
                      Heure limite — livraison MIDI (la veille)
                    </label>
                    <input
                      id="cutoffMidi"
                      name="cutoffMidi"
                      type="time"
                      required
                      defaultValue={settings.cutoffMidi}
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="cutoffSoir">
                      Heure limite — livraison SOIR (le jour même)
                    </label>
                    <input
                      id="cutoffSoir"
                      name="cutoffSoir"
                      type="time"
                      required
                      defaultValue={settings.cutoffSoir}
                      className="field-input"
                    />
                  </div>
                </div>
              </AdminForm>
              <p className="mt-3 text-xs leading-relaxed text-forest/55">
                Passé ce délai, le créneau n&apos;est plus proposé pour la date concernée. Les
                commandes manuelles saisies par l&apos;équipe ne sont pas bloquées par ces horaires.
              </p>
            </AdminSection>

            <AdminSection title="Mention affichée pour la livraison">
              <p className="flex items-start gap-2 rounded-2xl bg-cream px-4 py-3 text-sm font-bold text-forest">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-olive" />
                {settings.deliveryNote || "Aucune mention pour le moment."}
              </p>
              <Link href="/admin/reglages" className="btn-ghost mt-3">
                Modifier dans Réglages
              </Link>
              <p className="mt-3 text-xs leading-relaxed text-forest/55">
                Les quartiers desservis (« OULFA • HAY HASSANI • … ») et le texte de la section
                d&apos;accueil se modifient dans <strong>Textes &amp; FAQ</strong>.
              </p>
            </AdminSection>
          </div>
        </div>

        <AdminHint>
          Rappel : les frais de livraison sont figés dans chaque commande au moment de sa validation.
          Modifier une zone ou ses frais ne change donc jamais les commandes déjà passées.
        </AdminHint>
      </div>
    </>
  );
}
