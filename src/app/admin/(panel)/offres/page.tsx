import Image from "next/image";
import { Check, Package, RotateCcw, Trash2, Truck } from "lucide-react";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { archiveMenuItem, saveOffer } from "@/app/actions/admin-catalog";
import { presetsToText } from "@/server/admin";
import { centsToDhInput, formatDh } from "@/lib/money";
import { AdminForm } from "@/components/admin/AdminForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { AddPanel, AdminHint, AdminPageHeader, AdminSection } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Offres" };

type OfferItem = Prisma.OfferGetPayload<{ include: { presets: true } }>;

function toStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

function OfferFields({
  offer,
  nextOrder = 1,
}: {
  offer: OfferItem | null;
  nextOrder?: number;
}) {
  const bullets = toStrings(offer?.bullets);
  const presets = [...(offer?.presets ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="field-label" htmlFor={offer ? `o-title-${offer.id}` : "o-title-new"}>
          Titre de l&apos;offre
        </label>
        <input
          id={offer ? `o-title-${offer.id}` : "o-title-new"}
          name="titleFr"
          required
          maxLength={100}
          defaultValue={offer?.titleFr ?? ""}
          placeholder="Ex. Offre Découverte"
          className="field-input"
        />
      </div>
      <div>
        <label className="field-label" htmlFor={offer ? `o-sub-${offer.id}` : "o-sub-new"}>
          Sous-titre (optionnel)
        </label>
        <input
          id={offer ? `o-sub-${offer.id}` : "o-sub-new"}
          name="subtitleFr"
          maxLength={200}
          defaultValue={offer?.subtitleFr ?? ""}
          placeholder="Ex. Pour découvrir NQI"
          className="field-input"
        />
      </div>
      <div>
        <label className="field-label" htmlFor={offer ? `o-badge-${offer.id}` : "o-badge-new"}>
          Badge (optionnel)
        </label>
        <input
          id={offer ? `o-badge-${offer.id}` : "o-badge-new"}
          name="badge"
          maxLength={60}
          defaultValue={offer?.badge ?? ""}
          placeholder="Ex. 3 REPAS AU CHOIX"
          className="field-input"
        />
      </div>
      <div>
        <label className="field-label" htmlFor={offer ? `o-res-${offer.id}` : "o-res-new"}>
          Mention de réservation (optionnel)
        </label>
        <input
          id={offer ? `o-res-${offer.id}` : "o-res-new"}
          name="reservationNote"
          maxLength={160}
          defaultValue={offer?.reservationNote ?? ""}
          placeholder="Ex. Réservation à l'avance"
          className="field-input"
        />
      </div>
      <div>
        <label className="field-label" htmlFor={offer ? `o-meals-${offer.id}` : "o-meals-new"}>
          Nombre de repas
        </label>
        <input
          id={offer ? `o-meals-${offer.id}` : "o-meals-new"}
          name="mealCount"
          type="number"
          min="1"
          max="60"
          required
          defaultValue={offer?.mealCount ?? 3}
          className="field-input"
        />
      </div>
      <div>
        <label className="field-label" htmlFor={offer ? `o-mode-${offer.id}` : "o-mode-new"}>
          Calcul du prix
        </label>
        <select
          id={offer ? `o-mode-${offer.id}` : "o-mode-new"}
          name="priceMode"
          defaultValue={offer?.priceMode ?? "CALCULE"}
          className="field-input"
        >
          <option value="FORFAIT">Forfait — prix fixe pour l&apos;ensemble des repas</option>
          <option value="CALCULE">Calculé — somme des plats au prix de la carte</option>
        </select>
      </div>
      <div>
        <label className="field-label">
          Prix du forfait (DH)
          <input
            name="price"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            defaultValue={centsToDhInput(offer?.priceCents ?? null)}
            placeholder="Ex. 165 (pour un forfait uniquement)"
            className="field-input font-normal"
          />
        </label>
        <p className="mt-1 text-[0.7rem] text-forest/50">
          Obligatoire pour un forfait. Ignoré pour un prix calculé.
        </p>
      </div>
      <div>
        <label className="field-label" htmlFor={offer ? `o-sort-${offer.id}` : "o-sort-new"}>
          Ordre d&apos;affichage
        </label>
        <input
          id={offer ? `o-sort-${offer.id}` : "o-sort-new"}
          name="sortOrder"
          type="number"
          min="0"
          max="999"
          defaultValue={offer?.sortOrder ?? nextOrder}
          className="field-input"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor={offer ? `o-bul-${offer.id}` : "o-bul-new"}>
          Avantages affichés sur la carte (un par ligne, optionnel)
        </label>
        <textarea
          id={offer ? `o-bul-${offer.id}` : "o-bul-new"}
          name="bulletsText"
          rows={3}
          maxLength={800}
          defaultValue={bullets.join("\n")}
          placeholder={"Trois repas au choix\nRéservation anticipée"}
          className="field-input"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor={offer ? `o-pres-${offer.id}` : "o-pres-new"}>
          Composition pré-remplie (une famille par ligne : « Famille: nombre »)
        </label>
        <textarea
          id={offer ? `o-pres-${offer.id}` : "o-pres-new"}
          name="presetsText"
          rows={3}
          defaultValue={presetsToText(presets)}
          placeholder={"Poulet: 2\nBœuf: 1"}
          className="field-input font-mono text-sm"
        />
        <p className="mt-1 text-[0.7rem] text-forest/50">
          La somme des nombres doit être égale au nombre de repas de l&apos;offre. Les familles
          doivent correspondre à celles des protéines de la carte (ex. Poulet, Cheval, Bœuf). Les
          plats créés utilisent par défaut le premier accompagnement non « sans féculent » ; le
          client peut ensuite les modifier.
        </p>
      </div>
      <div className="sm:col-span-2">
        <ImageUploadField defaultValue={offer?.imageUrl ?? ""} label="Photo (optionnel)" />
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold text-forest">
        <input
          type="checkbox"
          name="includesDelivery"
          defaultChecked={offer?.includesDelivery ?? false}
          className="h-4 w-4 accent-forest"
        />
        Livraison offerte avec cette offre (sinon les frais de zone s&apos;ajoutent)
      </label>
      <label className="flex items-center gap-2 text-sm font-semibold text-forest">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={offer ? offer.isActive : true}
          className="h-4 w-4 accent-forest"
        />
        Visible sur le site
      </label>
    </div>
  );
}

export default async function AdminOffresPage() {
  const offers = await prisma.offer.findMany({
    include: { presets: { orderBy: { sortOrder: "asc" } } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const nextOrder = offers.reduce((max, o) => Math.max(max, o.sortOrder), 0) + 1;

  return (
    <>
      <AdminPageHeader
        title="Offres"
        description="Les formules affichées sur la page d'accueil. Chaque offre pré-remplit le panier avec sa composition ; le client peut ensuite adapter chaque plat."
      />

      <div className="space-y-5">
        <AdminHint>
          Une offre <strong>Calculée</strong> additionne les plats au prix de la carte et les frais
          de livraison de la zone s&apos;ajoutent au total ; c&apos;est le réglage des offres
          actuelles. Une offre <strong>Forfait</strong> applique un prix fixe au pack (suppléments
          éventuels en plus). Coche « Livraison offerte » seulement si l&apos;offre ne doit pas
          payer les frais de zone. Le paiement à l&apos;avance s&apos;affiche via la mention de
          réservation (ex. « Paiement à l&apos;avance »). Le nombre de repas du panier doit
          correspondre exactement à celui de l&apos;offre. Supprimer une offre ne modifie jamais les
          commandes passées.
        </AdminHint>

        <AdminSection
          title={`Offres (${offers.length})`}
          description="Décocher « Visible sur le site » masque l'offre sans la supprimer."
        >
          {offers.length === 0 ? (
            <p className="rounded-2xl bg-cream px-4 py-5 text-sm text-forest/60">
              Aucune offre pour le moment. Ajoute ta première formule ci-dessous.
            </p>
          ) : (
            <ul className="space-y-3">
              {offers.map((o) => {
                const archived = Boolean(o.archivedAt);
                const bullets = toStrings(o.bullets);
                return (
                  <li
                    key={o.id}
                    className="rounded-2xl border border-forest/10 bg-white p-4"
                  >
                    <div className="flex flex-wrap items-start gap-3">
                      {o.imageUrl ? (
                        <Image
                          src={o.imageUrl}
                          alt=""
                          width={56}
                          height={56}
                          unoptimized
                          className="h-14 w-14 shrink-0 rounded-xl object-cover"
                        />
                      ) : (
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-olive-50 text-forest/70">
                          <Package className="h-5 w-5" />
                        </span>
                      )}
                      <div className="min-w-[180px] flex-1">
                        <p className="text-base font-extrabold text-forest">
                          {o.titleFr}
                          {o.badge && (
                            <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-[0.65rem] font-extrabold uppercase tracking-wider text-forest">
                              {o.badge}
                            </span>
                          )}
                        </p>
                        {o.subtitleFr && <p className="text-xs text-forest/60">{o.subtitleFr}</p>}
                        <p className="mt-1.5 text-sm font-extrabold text-forest">
                          {o.mealCount} repas ·{" "}
                          {o.priceMode === "FORFAIT" && o.priceCents != null
                            ? formatDh(o.priceCents)
                            : "prix calculé selon la carte"}
                          {o.includesDelivery && (
                            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-orange px-2 py-0.5 text-[0.65rem] font-extrabold text-forest">
                              <Truck className="h-3 w-3" /> Livraison offerte
                            </span>
                          )}
                        </p>
                        {o.presets.length > 0 && (
                          <p className="mt-1 text-xs text-forest/65">
                            Composition :{" "}
                            {o.presets.map((p) => `${p.count} ${p.family}`).join(" · ")}
                          </p>
                        )}
                        {bullets.length > 0 && (
                          <ul className="mt-1.5 space-y-0.5 text-xs text-forest/60">
                            {bullets.map((b) => (
                              <li key={b} className="flex items-start gap-1.5">
                                <Check className="mt-0.5 h-3 w-3 shrink-0 text-olive" strokeWidth={3} />
                                {b}
                              </li>
                            ))}
                          </ul>
                        )}
                        {o.reservationNote && (
                          <p className="mt-1 text-xs font-semibold text-forest/55">
                            Mention : {o.reservationNote}
                          </p>
                        )}
                        <span className="mt-1.5 inline-flex flex-wrap gap-1.5">
                          {archived ? (
                            <span className="rounded-full bg-red-50 px-2 py-0.5 text-[0.65rem] font-bold text-red-700">
                              Supprimée (archivée)
                            </span>
                          ) : o.isActive ? (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[0.65rem] font-bold text-emerald-700">
                              Visible sur le site
                            </span>
                          ) : (
                            <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[0.65rem] font-bold text-forest/60">
                              Masquée
                            </span>
                          )}
                        </span>
                      </div>
                      <ActionButton
                        action={archiveMenuItem}
                        hidden={{ kind: "offer", id: o.id, mode: archived ? "restore" : "archive" }}
                        variant={archived ? "ghost" : "danger"}
                        confirmText={
                          archived
                            ? undefined
                            : `Supprimer l'offre « ${o.titleFr} » ? Les commandes passées ne changent pas.`
                        }
                      >
                        {archived ? (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                          </>
                        ) : (
                          <>
                            <Trash2 className="h-3.5 w-3.5" /> Supprimer
                          </>
                        )}
                      </ActionButton>
                    </div>

                    <details className="group mt-3">
                      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-extrabold text-orange-600 underline-offset-2 hover:underline [&::-webkit-details-marker]:hidden">
                        <span className="group-open:hidden">Modifier cette offre</span>
                        <span className="hidden group-open:inline">Fermer</span>
                      </summary>
                      <div className="mt-3 border-t border-forest/10 pt-4">
                        <AdminForm action={saveOffer} submitLabel="Enregistrer les modifications">
                          <input type="hidden" name="id" value={o.id} />
                          <OfferFields offer={o} />
                        </AdminForm>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          )}

          <AddPanel label="Ajouter une offre">
            <AdminForm action={saveOffer} submitLabel="Ajouter l'offre" resetOnSuccess>
              <OfferFields offer={null} nextOrder={nextOrder} />
            </AdminForm>
          </AddPanel>
        </AdminSection>
      </div>
    </>
  );
}
