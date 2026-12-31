"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Minus,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useCart } from "./CartProvider";
import { formatDh } from "@/lib/money";
import { priceLine } from "@/lib/pricing";
import { PAYMENT_LABELS, paymentModeFor } from "@/lib/payment";
import { deliveryDateOptions, formatDateFr } from "@/lib/cutoffs";
import { submitOrder } from "@/app/actions/orders";
import type { PublicSite } from "@/lib/public-site";
import { cn } from "@/lib/utils";

type Slot = "MIDI" | "SOIR";

type FormState = {
  customerName: string;
  customerPhone: string;
  addressLine: string;
  zoneId: string;
  slot: Slot;
  deliveryDate: string;
  note: string;
};

type ErrorState = { form?: string; field?: string } | null;

const inputCls = "field-input";

export function CartDrawer({ site }: { site: PublicSite }) {
  const cart = useCart();
  const router = useRouter();
  const { drawerOpen, closeDrawer, totals, catalog, lines, offerId } = cart;

  const [step, setStep] = useState<"cart" | "checkout">("cart");
  const [form, setForm] = useState<FormState>({
    customerName: "",
    customerPhone: "",
    addressLine: "",
    zoneId: "",
    slot: "MIDI",
    deliveryDate: "",
    note: "",
  });
  const [errors, setErrors] = useState<ErrorState>(null);
  const [pending, startTransition] = useTransition();

  // Synchronise la zone du panier avec le formulaire.
  const zoneId = cart.zoneId ?? "";
  useEffect(() => {
    setForm((f) => (f.zoneId === zoneId ? f : { ...f, zoneId }));
  }, [zoneId]);

  // À la fermeture, on revient à l'étape panier et on efface les erreurs.
  useEffect(() => {
    if (!drawerOpen) {
      setStep("cart");
      setErrors(null);
    }
  }, [drawerOpen]);

  // Verrouille le défilement de la page + fermeture avec Échap quand le panier est ouvert.
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen, closeDrawer]);

  const cutoffs = useMemo(
    () => ({ cutoffMidi: site.settings.cutoffMidi, cutoffSoir: site.settings.cutoffSoir }),
    [site.settings.cutoffMidi, site.settings.cutoffSoir],
  );

  const dateOptions = useMemo(
    () => deliveryDateOptions(form.slot, new Date(), cutoffs, 14),
    // Recalculé à chaque ouverture, changement de créneau ou passage à l'étape commande.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form.slot, cutoffs, drawerOpen, step],
  );

  const effectiveDate = dateOptions.includes(form.deliveryDate)
    ? form.deliveryDate
    : (dateOptions[0] ?? "");

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => (e?.field === key ? null : e));
  }

  function handleZoneChange(id: string) {
    cart.setZoneId(id || null);
    update("zoneId", id);
  }

  function handleSubmit() {
    setErrors(null);
    const payload = {
      customerName: form.customerName.trim(),
      customerPhone: form.customerPhone.trim(),
      addressLine: form.addressLine.trim(),
      zoneId: form.zoneId,
      deliveryDate: effectiveDate,
      slot: form.slot,
      note: form.note.trim(),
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
      const res = await submitOrder(payload);
      if (res.ok) {
        cart.clearCart();
        closeDrawer();
        router.push(`/commande/${res.token}`);
      } else {
        setErrors({ form: res.error, field: res.field });
      }
    });
  }

  if (!drawerOpen) return null;

  const t = totals;
  const zoneChosen = Boolean(cart.zoneId);
  const deliveryLabel = !zoneChosen
    ? "À l'étape suivante"
    : t.deliveryFeeCents === null
      ? "—"
      : t.deliveryIsFree
        ? "Offerte"
        : formatDh(t.deliveryFeeCents);

  const totalToShow = t.totalCents ?? t.subtotalCents;
  const isAdvance = t.offerApplied && t.offer != null;
  const paymentLabel = PAYMENT_LABELS[paymentModeFor(isAdvance)];
  const submitBlockedReason = !site.settings.acceptingOrders
    ? "Les commandes en ligne sont momentanément fermées."
    : t.hasErrors
      ? t.errorMessages[0]
      : t.offerMessage
        ? t.offerMessage
        : !cart.zoneId
          ? "Choisis ta zone de livraison."
          : !effectiveDate
            ? "Choisis une date de livraison."
            : null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Panier">
      <button
        type="button"
        aria-label="Fermer le panier"
        onClick={closeDrawer}
        className="absolute inset-0 h-full w-full bg-forest/55 backdrop-blur-[2px]"
        tabIndex={-1}
      />
      <aside className="absolute inset-y-0 right-0 flex h-full w-full flex-col bg-cream shadow-float sm:max-w-md">
        {/* En-tête */}
        <div className="flex items-center justify-between gap-3 border-b border-forest/10 bg-white px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2">
            {step === "checkout" && (
              <button
                type="button"
                onClick={() => setStep("cart")}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-forest/15 text-forest hover:bg-cream"
                aria-label="Retour au panier"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2 className="text-lg font-extrabold tracking-tight text-forest">
              {step === "cart" ? "Ton panier" : "Livraison & coordonnées"}
            </h2>
            {step === "cart" && t.mealCount > 0 && (
              <span className="rounded-full bg-olive-50 px-2.5 py-0.5 text-xs font-bold text-forest-700">
                {t.mealCount} repas
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-forest/15 text-forest hover:bg-cream"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === "cart" ? (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
              {lines.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-olive-50 text-forest">
                    <ShoppingBag className="h-7 w-7" />
                  </span>
                  <p className="mt-4 text-base font-extrabold text-forest">Ton panier est vide</p>
                  <p className="mt-1 max-w-xs text-sm text-forest/65">
                    Compose ton plat : une protéine, un accompagnement (ou sans féculent) et des
                    suppléments si tu veux.
                  </p>
                  <button type="button" onClick={closeDrawer} className="btn-dark mt-5">
                    Composer mon plat
                  </button>
                </div>
              ) : (
                <>
                  {offerId && (
                    <div
                      className={cn(
                        "mb-4 flex items-start gap-2.5 rounded-2xl px-3.5 py-3 text-sm",
                        t.offerApplied
                          ? "bg-olive-50 text-forest-800"
                          : "bg-amber-50 text-amber-900",
                      )}
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="flex-1">
                        {t.offerApplied && t.offer ? (
                          <p>
                            <strong>Offre « {t.offer.titleFr} » appliquée</strong> ({t.offer.mealCount}{" "}
                            repas). Ajuste chaque plat avec le crayon ou retire l&apos;offre.
                          </p>
                        ) : (
                          <p>{t.offerMessage}</p>
                        )}
                        <button
                          type="button"
                          onClick={() => cart.removeOffer()}
                          className="mt-1 text-xs font-bold underline underline-offset-2 hover:text-orange-600"
                        >
                          Retirer l&apos;offre
                        </button>
                      </div>
                    </div>
                  )}

                  <ul className="space-y-3">
                    {lines.map((line, idx) => {
                      const p = priceLine(catalog, line);
                      return (
                        <li
                          key={line.key}
                          className={cn(
                            "rounded-2xl border bg-white p-3.5",
                            p.error ? "border-red-300" : "border-forest/10",
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold leading-snug text-forest">
                                {p.protein?.nameFr ?? "Protéine indisponible"}{" "}
                                <span className="text-orange-600">+</span>{" "}
                                {p.carb?.nameFr ?? "Accompagnement indisponible"}
                              </p>
                              {p.noStarch && (
                                <p className="mt-0.5 text-xs font-semibold text-olive">
                                  Sans féculent · plus de légumes
                                </p>
                              )}
                              {p.supplements.length > 0 && (
                                <p className="mt-1 text-xs text-forest/65">
                                  {p.supplements
                                    .map((s) => `${s.quantity} × ${s.name}`)
                                    .join(" · ")}
                                </p>
                              )}
                              {p.error && (
                                <p className="mt-1 text-xs font-semibold text-red-700">
                                  {p.error}
                                </p>
                              )}
                            </div>
                            <div className="flex shrink-0 items-start gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  cart.setEditingKey(line.key);
                                  closeDrawer();
                                  window.setTimeout(() => {
                                    document
                                      .getElementById("configurateur")
                                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                                  }, 60);
                                }}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-forest/70 hover:bg-olive-50 hover:text-forest"
                                aria-label={`Modifier le plat ${idx + 1}`}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => cart.removeLine(line.key)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-red-700/80 hover:bg-red-50 hover:text-red-700"
                                aria-label={`Supprimer le plat ${idx + 1}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-3">
                            <div className="inline-flex items-center rounded-full border border-forest/15 bg-cream-50">
                              <button
                                type="button"
                                onClick={() => cart.setQuantity(line.key, line.quantity - 1)}
                                disabled={line.quantity <= 1}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-forest disabled:opacity-35"
                                aria-label="Diminuer la quantité"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-6 text-center text-sm font-extrabold text-forest">
                                {line.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => cart.setQuantity(line.key, line.quantity + 1)}
                                disabled={line.quantity >= 99}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-forest disabled:opacity-35"
                                aria-label="Augmenter la quantité"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-extrabold text-forest">
                                {formatDh(p.error ? 0 : p.lineTotalCents)}
                              </p>
                              {line.quantity > 1 && !p.error && (
                                <p className="text-[0.7rem] text-forest/55">
                                  {formatDh(p.unitPriceCents)} / plat
                                </p>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Vider le panier ?")) cart.clearCart();
                    }}
                    className="mt-3 text-xs font-semibold text-forest/55 underline underline-offset-2 hover:text-red-700"
                  >
                    Vider le panier
                  </button>

                  {/* Récapitulatif */}
                  <div className="mt-5 space-y-2 rounded-2xl border border-forest/10 bg-white p-4 text-sm">
                    {t.offerApplied && t.offer && t.offerPackCents != null ? (
                      <>
                        <div className="flex justify-between gap-3">
                          <span className="text-forest/70">
                            Offre « {t.offer.titleFr} » ({t.offer.mealCount} repas)
                          </span>
                          <span className="font-bold text-forest">
                            {formatDh(t.offerPackCents)}
                          </span>
                        </div>
                        {t.supplementsCents > 0 && (
                          <div className="flex justify-between gap-3">
                            <span className="text-forest/70">Suppléments</span>
                            <span className="font-bold text-forest">
                              {formatDh(t.supplementsCents)}
                            </span>
                          </div>
                        )}
                        {t.discountCents > 0 && (
                          <div className="flex justify-between gap-3 text-emerald-700">
                            <span>Économie offre</span>
                            <span className="font-bold">−{formatDh(t.discountCents)}</span>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex justify-between gap-3">
                        <span className="text-forest/70">Sous-total</span>
                        <span className="font-bold text-forest">{formatDh(t.subtotalCents)}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-3">
                      <span className="text-forest/70">
                        Livraison
                        {zoneChosen && (
                          <span className="block text-xs text-forest/50">
                            {catalog.zones.find((z) => z.id === cart.zoneId)?.name}
                          </span>
                        )}
                      </span>
                      <span
                        className={cn(
                          "font-bold",
                          t.deliveryIsFree && zoneChosen ? "text-emerald-700" : "text-forest",
                        )}
                      >
                        {deliveryLabel}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 border-t border-forest/10 pt-2.5">
                      <span className="font-extrabold text-forest">Total</span>
                      <span className="text-xl font-black text-forest">
                        {formatDh(totalToShow)}
                        {!zoneChosen && (
                          <span className="ml-1 text-[0.7rem] font-semibold text-forest/50">
                            hors livraison
                          </span>
                        )}
                      </span>
                    </div>
                    <p className="pt-1 text-xs text-forest/60">
                      {isAdvance
                        ? `${paymentLabel} (offre). Aucun paiement en ligne.`
                        : `${paymentLabel}. Aucun paiement en ligne.`}
                    </p>
                  </div>
                </>
              )}
            </div>

            {lines.length > 0 && (
              <div className="border-t border-forest/10 bg-white px-4 py-4 sm:px-5">
                {t.hasErrors && (
                  <p className="mb-2 text-xs font-semibold text-red-700">{t.errorMessages[0]}</p>
                )}
                {t.offerMessage && (
                  <p className="mb-2 text-xs font-semibold text-amber-800">{t.offerMessage}</p>
                )}
                {!cart.hydrated ? (
                  <div className="h-12 animate-pulse rounded-full bg-cream" />
                ) : (
                  <button
                    type="button"
                    onClick={() => setStep("checkout")}
                    disabled={t.hasErrors || Boolean(t.offerMessage)}
                    className="btn-primary w-full py-3.5 text-base"
                  >
                    Commander · {formatDh(t.subtotalCents)}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
              {lines.length === 0 ? (
                <div className="py-10 text-center text-sm text-forest/70">
                  Ton panier est vide.
                  <button
                    type="button"
                    onClick={() => setStep("cart")}
                    className="mt-3 block w-full font-bold text-orange-600 underline"
                  >
                    Retour au panier
                  </button>
                </div>
              ) : (
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!submitBlockedReason) handleSubmit();
                  }}
                >
                  {errors?.form && (
                    <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-semibold text-red-800">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{errors.form}</span>
                    </div>
                  )}

                  <div>
                    <label className="field-label" htmlFor="co-name">
                      Nom complet
                    </label>
                    <input
                      id="co-name"
                      name="customerName"
                      className={inputCls}
                      autoComplete="name"
                      placeholder="Ex. Amine Benali"
                      required
                      minLength={2}
                      maxLength={80}
                      value={form.customerName}
                      onChange={(e) => update("customerName", e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="field-label" htmlFor="co-phone">
                      Téléphone (WhatsApp de préférence)
                    </label>
                    <input
                      id="co-phone"
                      name="customerPhone"
                      type="tel"
                      inputMode="tel"
                      className={inputCls}
                      autoComplete="tel"
                      placeholder="06 12 34 56 78"
                      required
                      value={form.customerPhone}
                      onChange={(e) => update("customerPhone", e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="field-label" htmlFor="co-address">
                      Adresse de livraison
                    </label>
                    <textarea
                      id="co-address"
                      name="addressLine"
                      className={inputCls}
                      rows={2}
                      placeholder="Rue, résidence, appartement, étage, quartier…"
                      required
                      minLength={5}
                      maxLength={400}
                      value={form.addressLine}
                      onChange={(e) => update("addressLine", e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="field-label" htmlFor="co-zone">
                      Zone de livraison
                    </label>
                    <select
                      id="co-zone"
                      name="zoneId"
                      className={inputCls}
                      required
                      value={form.zoneId}
                      onChange={(e) => handleZoneChange(e.target.value)}
                    >
                      <option value="">Choisis ta zone…</option>
                      {catalog.zones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name} — {formatDh(z.feeCents)}
                          {z.freeFromMeals ? ` (offerte dès ${z.freeFromMeals} repas)` : ""}
                        </option>
                      ))}
                    </select>
                    {site.settings.deliveryNote && (
                      <p className="mt-1.5 text-xs text-forest/60">{site.settings.deliveryNote}</p>
                    )}
                  </div>

                  <fieldset>
                    <legend className="field-label">Créneau de livraison</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {(["MIDI", "SOIR"] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => update("slot", s)}
                          aria-pressed={form.slot === s}
                          className={cn(
                            "rounded-xl border px-3 py-2.5 text-sm font-bold transition",
                            form.slot === s
                              ? "border-orange bg-orange-100 text-forest"
                              : "border-forest/15 bg-white text-forest/70 hover:border-forest/30",
                          )}
                        >
                          {s === "MIDI" ? "Midi" : "Soir"}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 flex items-start gap-1.5 text-xs text-forest/60">
                      <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        Midi : commande avant {site.settings.cutoffMidi} la veille · Soir : avant{" "}
                        {site.settings.cutoffSoir} le jour même (heure de Casablanca).
                      </span>
                    </p>
                  </fieldset>

                  <div>
                    <label className="field-label" htmlFor="co-date">
                      Date de livraison
                    </label>
                    <select
                      id="co-date"
                      name="deliveryDate"
                      className={cn(inputCls, "capitalize")}
                      required
                      value={effectiveDate}
                      onChange={(e) => update("deliveryDate", e.target.value)}
                    >
                      {dateOptions.length === 0 && <option value="">Aucune date disponible</option>}
                      {dateOptions.map((d) => (
                        <option key={d} value={d}>
                          {formatDateFr(d)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="field-label" htmlFor="co-note">
                      Note (optionnel)
                    </label>
                    <textarea
                      id="co-note"
                      name="note"
                      className={inputCls}
                      rows={2}
                      placeholder="Allergies, précisions d'accès, sans piment…"
                      maxLength={600}
                      value={form.note}
                      onChange={(e) => update("note", e.target.value)}
                    />
                  </div>

                  <div className="space-y-2 rounded-2xl border border-forest/10 bg-white p-4 text-sm">
                    <div className="flex justify-between text-forest/70">
                      <span>
                        {t.offerApplied && t.offer
                          ? `Offre « ${t.offer.titleFr} »${t.supplementsCents > 0 ? " + suppléments" : ""}`
                          : `${t.mealCount} repas`}
                      </span>
                      <span className="font-bold text-forest">{formatDh(t.subtotalCents)}</span>
                    </div>
                    <div className="flex justify-between text-forest/70">
                      <span>Livraison</span>
                      <span className={cn("font-bold", t.deliveryIsFree ? "text-emerald-700" : "text-forest")}>
                        {deliveryLabel}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between border-t border-forest/10 pt-2">
                      <span className="font-extrabold text-forest">
                        {isAdvance ? "Total à payer à l'avance" : "Total à payer à la livraison"}
                      </span>
                      <span className="text-xl font-black text-forest">
                        {t.totalCents != null ? formatDh(t.totalCents) : "—"}
                      </span>
                    </div>
                  </div>

                  {submitBlockedReason && (
                    <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                      {submitBlockedReason}
                    </p>
                  )}

                  {site.settings.acceptingOrders ? (
                    <button
                      type="submit"
                      disabled={pending || Boolean(submitBlockedReason)}
                      className="btn-primary w-full py-3.5 text-base"
                    >
                      {pending ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" /> Envoi en cours…
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-5 w-5" /> Envoyer ma commande
                        </>
                      )}
                    </button>
                  ) : (
                    <p className="rounded-xl bg-red-50 px-3.5 py-3 text-sm font-semibold text-red-800">
                      Les commandes en ligne sont momentanément fermées. Écris-nous sur WhatsApp.
                    </p>
                  )}
                  <p className="text-center text-xs text-forest/55">
                    En envoyant, tu acceptes d&apos;être contacté(e) sur WhatsApp pour confirmer la
                    commande. {paymentLabel}
                    {isAdvance ? " (offre)." : "."}
                  </p>
                </form>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
