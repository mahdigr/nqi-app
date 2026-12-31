"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  buildPackLines,
  computeTotals,
  priceLine,
  type CartLineInput,
} from "@/lib/pricing";
import { formatDh } from "@/lib/money";
import { PAYMENT_LABELS, paymentModeFor } from "@/lib/payment";
import { todayCasablanca } from "@/lib/cutoffs";
import { createManualOrderAction } from "@/app/actions/admin-orders";
import type { PublicSite } from "@/lib/public-site";
import { cn } from "@/lib/utils";

let keySeq = 0;
function makeKey() {
  keySeq += 1;
  return `m-${Date.now().toString(36)}-${keySeq}`;
}

export function ManualOrderForm({ site }: { site: PublicSite }) {
  const router = useRouter();
  const catalog = site.catalog;

  const [lines, setLines] = useState<CartLineInput[]>([]);
  const [offerId, setOfferId] = useState<string | null>(null);
  const [proteinId, setProteinId] = useState(site.proteins[0]?.id ?? "");
  const [carbId, setCarbId] = useState(
    site.carbs.find((c) => !c.isNoStarch)?.id ?? site.carbs[0]?.id ?? "",
  );
  const [supps, setSupps] = useState<Record<string, number>>({});
  const [qty, setQty] = useState(1);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [zoneId, setZoneId] = useState(site.zones[0]?.id ?? "");
  const [deliveryDate, setDeliveryDate] = useState(todayCasablanca());
  const [slot, setSlot] = useState<"MIDI" | "SOIR">("MIDI");
  const [note, setNote] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const families = useMemo(() => {
    const map = new Map<string, typeof site.proteins>();
    for (const p of site.proteins) {
      const list = map.get(p.family) ?? [];
      list.push(p);
      map.set(p.family, list);
    }
    return Array.from(map.entries());
  }, [site.proteins]);

  const draftSupps = useMemo(
    () =>
      Object.entries(supps)
        .filter(([, q]) => q > 0)
        .map(([supplementId, quantity]) => ({ supplementId, quantity })),
    [supps],
  );
  const draftSuppCount = draftSupps.reduce((sum, s) => sum + s.quantity, 0);

  const draftLine: CartLineInput = {
    key: "__draft__",
    proteinId,
    carbId,
    supplements: draftSupps,
    quantity: qty,
  };
  const draftPriced = useMemo(
    () => priceLine(catalog, draftLine),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalog, proteinId, carbId, supps, qty],
  );

  const totals = useMemo(
    () => computeTotals(catalog, lines, { offerId, zoneId: zoneId || null }),
    [catalog, lines, offerId, zoneId],
  );

  function setSupp(id: string, next: number) {
    setSupps((prev) => {
      const cur = prev[id] ?? 0;
      const others = Object.entries(prev)
        .filter(([k]) => k !== id)
        .reduce((sum, [, q]) => sum + q, 0);
      const clamped = Math.max(0, Math.min(next, catalog.maxSupplements - others));
      if (clamped === cur) return prev;
      const copy = { ...prev };
      if (clamped === 0) delete copy[id];
      else copy[id] = clamped;
      return copy;
    });
  }

  function addLine() {
    if (draftPriced.error) return;
    setLines((prev) => [
      ...prev,
      { key: makeKey(), proteinId, carbId, supplements: draftSupps, quantity: qty },
    ]);
    // Une ligne ajoutée hors offre ne correspond plus au forfait : on retire l'offre.
    setOfferId(null);
    setSupps({});
    setQty(1);
    setOkMsg(null);
    setError(null);
  }

  function prefillOffer(id: string) {
    if (!id) {
      setOfferId(null);
      return;
    }
    const offer = catalog.offers.find((o) => o.id === id);
    if (!offer) return;
    const pack = buildPackLines(catalog, offer, makeKey);
    if (!pack) {
      setError("Impossible de pré-remplir cette offre (un ingrédient manque dans la carte).");
      return;
    }
    setLines(pack);
    setOfferId(id);
    setError(null);
  }

  function submit() {
    setError(null);
    setOkMsg(null);
    if (lines.length === 0) {
      setError("Ajoute au moins un plat à la commande.");
      return;
    }
    const payload = {
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      addressLine: addressLine.trim(),
      zoneId,
      deliveryDate,
      slot,
      note: note.trim(),
      lines: lines.map((l) => ({
        key: l.key,
        proteinId: l.proteinId,
        carbId: l.carbId,
        supplements: l.supplements,
        quantity: l.quantity,
      })),
      offerId,
    };
    startTransition(async () => {
      const res = await createManualOrderAction(payload);
      if (res.ok) {
        setOkMsg("Commande enregistrée. Ouverture de la fiche…");
        router.push(`/admin/commandes/${res.id}`);
      } else {
        setError(res.error);
      }
    });
  }

  const blocked =
    lines.length === 0
      ? "Ajoute au moins un plat."
      : totals.hasErrors
        ? totals.errorMessages[0]
        : totals.offerMessage
          ? totals.offerMessage
          : !zoneId
            ? "Choisis une zone de livraison."
            : null;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-5">
        {/* Ajout d'un plat */}
        <section className="card-nqi p-5 sm:p-6">
          <h2 className="text-lg font-extrabold tracking-tight text-forest">1. Ajouter un plat</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="mo-protein">
                Protéine
              </label>
              <select
                id="mo-protein"
                className="field-input"
                value={proteinId}
                onChange={(e) => setProteinId(e.target.value)}
              >
                {families.map(([family, items]) => (
                  <optgroup key={family} label={family}>
                    {items.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameFr}
                        {p.priceDeltaCents > 0 ? ` (+${formatDh(p.priceDeltaCents)})` : ""}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="mo-carb">
                Accompagnement
              </label>
              <select
                id="mo-carb"
                className="field-input"
                value={carbId}
                onChange={(e) => setCarbId(e.target.value)}
              >
                {site.carbs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameFr}
                    {c.isNoStarch ? " (plus de légumes)" : ""}
                    {c.priceDeltaCents > 0 ? ` (+${formatDh(c.priceDeltaCents)})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="field-label mt-4">
            Suppléments ({draftSuppCount}/{catalog.maxSupplements})
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {site.supplements.map((s) => {
              const q = supps[s.id] ?? 0;
              const canAdd = q > 0 || draftSuppCount < catalog.maxSupplements;
              return (
                <li
                  key={s.id}
                  className="flex items-center gap-2 rounded-xl border border-forest/10 bg-white px-3 py-2"
                >
                  <span className="min-w-0 flex-1 text-sm font-semibold leading-snug text-forest">
                    {s.nameFr}
                    <span className="ml-1 text-xs font-extrabold text-orange-600">
                      +{formatDh(s.priceCents)}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center rounded-full border border-forest/15 bg-cream-50">
                    <button
                      type="button"
                      onClick={() => setSupp(s.id, q - 1)}
                      disabled={q <= 0}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full text-forest disabled:opacity-30"
                      aria-label={`Retirer ${s.nameFr}`}
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-extrabold text-forest">{q}</span>
                    <button
                      type="button"
                      onClick={() => setSupp(s.id, q + 1)}
                      disabled={!canAdd}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full text-forest disabled:opacity-30"
                      aria-label={`Ajouter ${s.nameFr}`}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2">
              <span className="text-sm font-semibold text-forest/70">Quantité</span>
              <div className="inline-flex items-center rounded-full border border-forest/15 bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-forest disabled:opacity-30"
                  aria-label="Diminuer la quantité"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-extrabold text-forest">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(99, q + 1))}
                  disabled={qty >= 99}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-forest disabled:opacity-30"
                  aria-label="Augmenter la quantité"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="text-sm text-forest/70">
              Prix du plat :{" "}
              <strong className="text-base font-black text-forest">
                {formatDh(draftPriced.unitPriceCents)}
              </strong>
              {qty > 1 && (
                <span className="ml-1 text-xs text-forest/50">
                  · total {formatDh(draftPriced.unitPriceCents * qty)}
                </span>
              )}
            </p>
          </div>
          {draftPriced.error && (
            <p className="mt-2 text-xs font-semibold text-red-700">{draftPriced.error}</p>
          )}
          <button
            type="button"
            onClick={addLine}
            disabled={Boolean(draftPriced.error)}
            className="btn-primary mt-4 w-full py-3 sm:w-auto"
          >
            <ShoppingBag className="h-4 w-4" /> Ajouter ce plat à la commande
          </button>
        </section>

        {/* Plats de la commande */}
        <section className="card-nqi p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold tracking-tight text-forest">
              2. Plats de la commande
            </h2>
            {lines.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setLines([]);
                  setOfferId(null);
                }}
                className="text-xs font-semibold text-forest/55 underline underline-offset-2 hover:text-red-700"
              >
                Vider
              </button>
            )}
          </div>

          <div className="mt-4">
            <label className="field-label" htmlFor="mo-offer">
              Offre (optionnel)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                id="mo-offer"
                className="field-input"
                value={offerId ?? ""}
                onChange={(e) => prefillOffer(e.target.value)}
              >
                <option value="">Aucune offre — prix de la carte</option>
                {catalog.offers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.titleFr} ({o.mealCount} repas
                    {o.priceMode === "FORFAIT" && o.priceCents != null
                      ? ` — ${formatDh(o.priceCents)}`
                      : " — prix calculé"}
                    )
                  </option>
                ))}
              </select>
              {offerId && (
                <button
                  type="button"
                  onClick={() => prefillOffer(offerId)}
                  className="btn-ghost shrink-0"
                >
                  <Wand2 className="h-3.5 w-3.5" /> Re-pré-remplir
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs text-forest/55">
              Choisir une offre pré-remplit la commande avec sa composition par défaut. Tu peux
              ensuite remplacer un plat en le supprimant puis en ajoutant un autre.
            </p>
          </div>

          {lines.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-cream px-4 py-6 text-center text-sm text-forest/60">
              Aucun plat pour le moment. Ajoute un plat ci-dessus ou choisis une offre.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-forest/10 rounded-2xl border border-forest/10 bg-white">
              {lines.map((line, idx) => {
                const p = priceLine(catalog, line);
                return (
                  <li key={line.key} className="flex flex-wrap items-center gap-3 px-3.5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-forest">
                        {p.protein?.nameFr ?? "?"} <span className="text-orange-600">+</span>{" "}
                        {p.carb?.nameFr ?? "?"}
                      </p>
                      {p.noStarch && (
                        <p className="text-xs font-semibold text-olive">Sans féculent</p>
                      )}
                      {p.supplements.length > 0 && (
                        <p className="text-xs text-forest/60">
                          {p.supplements.map((s) => `${s.quantity} × ${s.name}`).join(" · ")}
                        </p>
                      )}
                      {p.error && <p className="text-xs font-semibold text-red-700">{p.error}</p>}
                    </div>
                    <div className="inline-flex shrink-0 items-center rounded-full border border-forest/15 bg-cream-50">
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx ? { ...l, quantity: Math.max(1, l.quantity - 1) } : l,
                            ),
                          )
                        }
                        disabled={line.quantity <= 1}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-forest disabled:opacity-30"
                        aria-label="Diminuer la quantité"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-extrabold text-forest">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx ? { ...l, quantity: Math.min(99, l.quantity + 1) } : l,
                            ),
                          )
                        }
                        disabled={line.quantity >= 99}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-forest disabled:opacity-30"
                        aria-label="Augmenter la quantité"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="w-20 shrink-0 text-right text-sm font-extrabold text-forest">
                      {p.error ? "—" : formatDh(p.lineTotalCents)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-red-700/80 hover:bg-red-50"
                      aria-label="Supprimer ce plat"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Colonne droite */}
      <div className="space-y-5 xl:sticky xl:top-6 xl:self-start">
        <section className="card-nqi p-5 sm:p-6">
          <h2 className="text-lg font-extrabold tracking-tight text-forest">
            3. Client &amp; livraison
          </h2>
          <div className="mt-4 space-y-3.5">
            <div>
              <label className="field-label" htmlFor="mo-name">
                Nom du client
              </label>
              <input
                id="mo-name"
                className="field-input"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ex. Amine Benali"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="mo-phone">
                Téléphone
              </label>
              <input
                id="mo-phone"
                type="tel"
                className="field-input"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="06 12 34 56 78"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="mo-address">
                Adresse
              </label>
              <textarea
                id="mo-address"
                rows={2}
                className="field-input"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="Rue, résidence, appartement, quartier…"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="mo-zone">
                Zone de livraison
              </label>
              <select
                id="mo-zone"
                className="field-input"
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
              >
                <option value="">Choisir…</option>
                {catalog.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} — {formatDh(z.feeCents)}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label" htmlFor="mo-date">
                  Date
                </label>
                <input
                  id="mo-date"
                  type="date"
                  className="field-input"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="mo-slot">
                  Créneau
                </label>
                <select
                  id="mo-slot"
                  className="field-input"
                  value={slot}
                  onChange={(e) => setSlot(e.target.value as "MIDI" | "SOIR")}
                >
                  <option value="MIDI">Midi</option>
                  <option value="SOIR">Soir</option>
                </select>
              </div>
            </div>
            <p className="text-xs text-forest/55">
              Commande manuelle : les heures limites de commande ne s&apos;appliquent pas.
            </p>
            <div>
              <label className="field-label" htmlFor="mo-note">
                Note (optionnel)
              </label>
              <textarea
                id="mo-note"
                rows={2}
                className="field-input"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Précisions, allergies…"
              />
            </div>
          </div>
        </section>

        <section className="card-nqi p-5 sm:p-6">
          <h2 className="text-lg font-extrabold tracking-tight text-forest">Total</h2>
          <div className="mt-3 space-y-2 text-sm">
            {totals.offerApplied && totals.offer && totals.offerPackCents != null ? (
              <>
                <div className="flex justify-between gap-3">
                  <span className="text-forest/70">
                    Offre « {totals.offer.titleFr} » ({totals.offer.mealCount} repas)
                  </span>
                  <span className="font-bold text-forest">{formatDh(totals.offerPackCents)}</span>
                </div>
                {totals.supplementsCents > 0 && (
                  <div className="flex justify-between gap-3">
                    <span className="text-forest/70">Suppléments</span>
                    <span className="font-bold text-forest">{formatDh(totals.supplementsCents)}</span>
                  </div>
                )}
              </>
            ) : (
              <div className="flex justify-between gap-3">
                <span className="text-forest/70">
                  Sous-total ({totals.mealCount} repas)
                </span>
                <span className="font-bold text-forest">{formatDh(totals.subtotalCents)}</span>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <span className="text-forest/70">Livraison</span>
              <span
                className={cn(
                  "font-bold",
                  totals.deliveryIsFree && zoneId ? "text-emerald-700" : "text-forest",
                )}
              >
                {totals.deliveryFeeCents == null
                  ? "—"
                  : totals.deliveryIsFree
                    ? "Offerte"
                    : formatDh(totals.deliveryFeeCents)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t border-forest/10 pt-2.5">
              <span className="font-extrabold text-forest">Total</span>
              <span className="text-xl font-black text-forest">
                {totals.totalCents != null ? formatDh(totals.totalCents) : "—"}
              </span>
            </div>
            <p className="text-xs text-forest/55">
              {PAYMENT_LABELS[paymentModeFor(Boolean(totals.offerApplied && totals.offer))]}
              {totals.offerApplied && totals.offer ? " (offre)" : " (espèces)"}.
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          )}
          {okMsg && (
            <p className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> {okMsg}
            </p>
          )}

          {blocked && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
              {blocked}
            </p>
          )}

          <button
            type="button"
            onClick={submit}
            disabled={pending || Boolean(blocked)}
            className="btn-primary mt-4 w-full py-3.5 text-base"
          >
            {pending ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" /> Enregistrement…
              </>
            ) : (
              <>
                <CheckCircle2 className="h-5 w-5" /> Enregistrer la commande
              </>
            )}
          </button>
          <p className="mt-2 text-center text-xs text-forest/55">
            Les prix sont recalculés côté serveur et figés dans la commande. Les 3 notifications
            WhatsApp sont tentées comme pour une commande du site.
          </p>
        </section>
      </div>
    </div>
  );
}
