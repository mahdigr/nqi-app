"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Check,
  CheckCircle2,
  Leaf,
  Minus,
  Pencil,
  Plus,
  ShoppingBag,
  X,
} from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { priceLine } from "@/lib/pricing";
import { formatDh } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { PublicSite } from "@/lib/public-site";

type Draft = {
  proteinId: string;
  carbId: string;
  supplements: { supplementId: string; quantity: number }[];
  quantity: number;
};

function StepTitle({
  step,
  title,
  hint,
}: {
  step: string;
  title: string;
  hint?: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-black text-cream">
        {step}
      </span>
      <div>
        <h3 className="text-base font-extrabold leading-tight text-forest sm:text-lg">{title}</h3>
        {hint && <p className="mt-0.5 text-xs text-forest/60 sm:text-sm">{hint}</p>}
      </div>
    </div>
  );
}

export function Configurator({ site }: { site: PublicSite }) {
  const cart = useCart();
  const catalog = site.catalog;
  const { editingKey, lines, offerId, totals } = cart;

  const firstProtein = site.proteins[0]?.id ?? "";
  const firstCarb =
    site.carbs.find((c) => !c.isNoStarch)?.id ?? site.carbs[0]?.id ?? "";

  const makeDefault = (): Draft => ({
    proteinId: firstProtein,
    carbId: firstCarb,
    supplements: [],
    quantity: 1,
  });

  const [draft, setDraft] = useState<Draft>(makeDefault);
  const [added, setAdded] = useState(false);
  const timerRef = useRef<number | null>(null);

  const editingLine = editingKey ? (lines.find((l) => l.key === editingKey) ?? null) : null;
  const isEditing = Boolean(editingLine);

  // Chargement du plat à modifier quand on clique sur le crayon dans le panier.
  useEffect(() => {
    if (!editingKey) return;
    const line = lines.find((l) => l.key === editingKey);
    if (!line) {
      cart.setEditingKey(null);
      return;
    }
    const proteinOk = site.proteins.some((p) => p.id === line.proteinId);
    const carbOk = site.carbs.some((c) => c.id === line.carbId);
    setDraft({
      proteinId: proteinOk ? line.proteinId : firstProtein,
      carbId: carbOk ? line.carbId : firstCarb,
      supplements: line.supplements.filter((s) =>
        site.supplements.some((x) => x.id === s.supplementId),
      ),
      quantity: line.quantity,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingKey]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const priced = useMemo(
    () =>
      priceLine(catalog, {
        key: editingKey ?? "__draft__",
        proteinId: draft.proteinId,
        carbId: draft.carbId,
        supplements: draft.supplements,
        quantity: draft.quantity,
      }),
    [catalog, draft, editingKey],
  );

  const totalSupplements = draft.supplements.reduce((sum, s) => sum + s.quantity, 0);
  const maxSupp = catalog.maxSupplements;
  const carb = catalog.carbs.find((c) => c.id === draft.carbId) ?? null;
  const vegetableNames = site.vegetables.map((v) => v.nameFr);

  const families = useMemo(() => {
    const map = new Map<string, typeof site.proteins>();
    for (const p of site.proteins) {
      const list = map.get(p.family) ?? [];
      list.push(p);
      map.set(p.family, list);
    }
    return Array.from(map.entries());
  }, [site.proteins]);

  const appliedOffer = offerId && totals.offerApplied ? totals.offer : null;

  function setSuppQty(supplementId: string, nextQty: number) {
    setDraft((d) => {
      const current = d.supplements.find((s) => s.supplementId === supplementId)?.quantity ?? 0;
      const others = d.supplements
        .filter((s) => s.supplementId !== supplementId)
        .reduce((sum, s) => sum + s.quantity, 0);
      const clamped = Math.max(0, Math.min(nextQty, 20, maxSupp - others));
      if (clamped === current) return d;
      const rest = d.supplements.filter((s) => s.supplementId !== supplementId);
      return {
        ...d,
        supplements: clamped > 0 ? [...rest, { supplementId, quantity: clamped }] : rest,
      };
    });
  }

  function resetDraft() {
    setDraft(makeDefault());
  }

  function handleSubmit() {
    if (priced.error) return;
    const newLine = {
      proteinId: draft.proteinId,
      carbId: draft.carbId,
      supplements: draft.supplements.filter((s) => s.quantity > 0),
      quantity: draft.quantity,
    };
    if (isEditing && editingKey) {
      cart.updateLine(editingKey, newLine);
      cart.setEditingKey(null);
    } else {
      cart.addLine(newLine);
    }
    resetDraft();
    setAdded(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setAdded(false), 2600);
  }

  function cancelEditing() {
    cart.setEditingKey(null);
    resetDraft();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-5">
        {appliedOffer && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-olive/30 bg-olive-50 px-4 py-3 text-sm text-forest-800">
            <p>
              <strong>Offre « {appliedOffer.titleFr} » appliquée</strong> ({appliedOffer.mealCount}{" "}
              repas). Modifie un plat existant avec le crayon dans le panier, ou ajoute un plat à la
              carte — l&apos;offre sera alors retirée.
            </p>
            <button
              type="button"
              onClick={() => cart.removeOffer()}
              className="text-xs font-extrabold underline underline-offset-2 hover:text-orange-600"
            >
              Retirer l&apos;offre
            </button>
          </div>
        )}

        {isEditing && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange/40 bg-orange-100 px-4 py-3 text-sm text-forest">
            <p className="flex items-center gap-2 font-semibold">
              <Pencil className="h-4 w-4" /> Tu modifies un plat déjà dans ton panier.
            </p>
            <button
              type="button"
              onClick={cancelEditing}
              className="inline-flex items-center gap-1 text-xs font-extrabold underline underline-offset-2 hover:text-orange-600"
            >
              <X className="h-3.5 w-3.5" /> Annuler la modification
            </button>
          </div>
        )}

        {/* 1. Protéine */}
        <section className="card-nqi p-5 sm:p-6">
          <StepTitle
            step="1"
            title="Choisis ta protéine"
            hint="Obligatoire · 150 g de source de protéine mesurée cuite"
          />
          <div className="space-y-5">
            {families.map(([family, items]) => (
              <div key={family}>
                <p className="mb-2 text-[0.7rem] font-extrabold uppercase tracking-[0.16em] text-olive">
                  {family}
                </p>
                <div
                  role="radiogroup"
                  aria-label={`Protéine — ${family}`}
                  className="grid gap-2.5 sm:grid-cols-2"
                >
                  {items.map((p) => {
                    const selected = draft.proteinId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setDraft((d) => ({ ...d, proteinId: p.id }))}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition",
                          selected
                            ? "border-orange bg-orange-100/60 shadow-sm"
                            : "border-forest/10 bg-white hover:border-forest/25",
                        )}
                      >
                        {p.imageUrl ? (
                          <Image
                            src={p.imageUrl}
                            alt=""
                            width={52}
                            height={52}
                            className="h-13 w-13 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <span
                            className={cn(
                              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                              selected ? "border-orange bg-orange" : "border-forest/25 bg-white",
                            )}
                          >
                            {selected && <Check className="h-3 w-3 text-forest" strokeWidth={3.5} />}
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-extrabold leading-snug text-forest">
                            {p.nameFr}
                          </span>
                          {p.descriptionFr && (
                            <span className="mt-0.5 block text-xs leading-snug text-forest/60">
                              {p.descriptionFr}
                            </span>
                          )}
                          <span className="mt-1 inline-block text-xs font-bold text-orange-600">
                            {p.priceDeltaCents > 0
                              ? `+${formatDh(p.priceDeltaCents)}`
                              : "Inclus dans le prix de base"}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Accompagnement */}
        <section className="card-nqi p-5 sm:p-6">
          <StepTitle
            step="2"
            title="Choisis ton accompagnement"
            hint="200 g de source de glucides — ou « sans féculent » pour plus de légumes"
          />
          <div role="radiogroup" aria-label="Accompagnement" className="grid gap-2.5 sm:grid-cols-2">
            {site.carbs.map((c) => {
              const selected = draft.carbId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setDraft((d) => ({ ...d, carbId: c.id }))}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition",
                    selected
                      ? "border-orange bg-orange-100/60 shadow-sm"
                      : "border-forest/10 bg-white hover:border-forest/25",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                      selected ? "border-orange bg-orange" : "border-forest/25 bg-white",
                    )}
                  >
                    {selected && <Check className="h-3 w-3 text-forest" strokeWidth={3.5} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-extrabold leading-snug text-forest">
                      {c.nameFr}
                    </span>
                    {c.isNoStarch ? (
                      <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-olive">
                        <Leaf className="h-3.5 w-3.5" /> Plus de légumes
                      </span>
                    ) : (
                      c.descriptionFr && (
                        <span className="mt-0.5 block text-xs leading-snug text-forest/60">
                          {c.descriptionFr}
                        </span>
                      )
                    )}
                    <span className="mt-1 block text-xs font-bold text-orange-600">
                      {c.priceDeltaCents > 0
                        ? `+${formatDh(c.priceDeltaCents)}`
                        : c.isNoStarch
                          ? "Même prix"
                          : "Inclus dans le prix de base"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Légumes */}
        <section className="card-nqi p-5 sm:p-6">
          <StepTitle step="3" title="Légumes sautés" hint="Toujours inclus, selon la saison" />
          <div className="flex flex-wrap gap-2">
            {(vegetableNames.length ? vegetableNames : ["Légumes de saison"]).map((name) => (
              <span
                key={name}
                className="inline-flex items-center gap-1.5 rounded-full bg-olive-50 px-3 py-1.5 text-xs font-bold text-forest-700"
              >
                <Check className="h-3.5 w-3.5 text-olive" strokeWidth={3} /> {name}
              </span>
            ))}
          </div>
          {carb?.isNoStarch && (
            <p className="mt-3 rounded-xl bg-olive-50 px-3.5 py-2.5 text-xs font-semibold text-forest-700">
              Sans féculent : on remplace les 200 g de glucides par une portion plus généreuse de
              légumes sautés.
            </p>
          )}
        </section>

        {/* 4. Suppléments */}
        <section className="card-nqi p-5 sm:p-6">
          <StepTitle
            step="4"
            title="Ajoute des suppléments"
            hint={`Optionnel · jusqu'à ${maxSupp} suppléments par plat`}
          />
          {site.supplements.length === 0 ? (
            <p className="text-sm text-forest/60">Aucun supplément disponible pour le moment.</p>
          ) : (
            <ul className="divide-y divide-forest/8 rounded-2xl border border-forest/10 bg-white">
              {site.supplements.map((s) => {
                const qty = draft.supplements.find((x) => x.supplementId === s.id)?.quantity ?? 0;
                const canAdd = qty > 0 || totalSupplements < maxSupp;
                return (
                  <li key={s.id} className="flex items-center gap-3 p-3">
                    {s.imageUrl && (
                      <Image
                        src={s.imageUrl}
                        alt=""
                        width={40}
                        height={40}
                        className="h-10 w-10 shrink-0 rounded-lg object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold leading-snug text-forest">{s.nameFr}</p>
                      {s.descriptionFr && (
                        <p className="text-xs text-forest/55">{s.descriptionFr}</p>
                      )}
                    </div>
                    <span className="shrink-0 text-xs font-extrabold text-orange-600">
                      +{formatDh(s.priceCents)}
                    </span>
                    <div className="inline-flex shrink-0 items-center rounded-full border border-forest/15 bg-cream-50">
                      <button
                        type="button"
                        onClick={() => setSuppQty(s.id, qty - 1)}
                        disabled={qty <= 0}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-forest disabled:opacity-30"
                        aria-label={`Retirer ${s.nameFr}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-extrabold text-forest">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSuppQty(s.id, qty + 1)}
                        disabled={!canAdd}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-forest disabled:opacity-30"
                        aria-label={`Ajouter ${s.nameFr}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-3 text-xs font-semibold text-forest/60">
            {totalSupplements}/{maxSupp} suppléments sélectionnés
            {totalSupplements >= maxSupp && " — maximum atteint"}
          </p>
        </section>
      </div>

      {/* Récapitulatif du plat */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card-nqi overflow-hidden">
          <div className="bg-forest px-5 py-4 text-cream">
            <p className="eyebrow text-orange">Ton plat</p>
            <p className="mt-1 text-lg font-extrabold">{isEditing ? "Modifier le plat" : "Récapitulatif"}</p>
          </div>
          <div className="space-y-3 p-5 text-sm">
            <div>
              <p className="text-[0.7rem] font-bold uppercase tracking-wider text-forest/45">
                Protéine
              </p>
              <p className="font-bold text-forest">
                {priced.protein?.nameFr ?? "À choisir"}
                {priced.proteinDeltaCents > 0 && (
                  <span className="ml-1 text-xs font-bold text-orange-600">
                    +{formatDh(priced.proteinDeltaCents)}
                  </span>
                )}
              </p>
            </div>
            <div>
              <p className="text-[0.7rem] font-bold uppercase tracking-wider text-forest/45">
                Accompagnement
              </p>
              <p className="font-bold text-forest">
                {priced.carb?.nameFr ?? "À choisir"}
                {priced.noStarch && <span className="ml-1 text-xs font-semibold text-olive">· plus de légumes</span>}
                {priced.carbDeltaCents > 0 && (
                  <span className="ml-1 text-xs font-bold text-orange-600">
                    +{formatDh(priced.carbDeltaCents)}
                  </span>
                )}
              </p>
            </div>
            <div>
              <p className="text-[0.7rem] font-bold uppercase tracking-wider text-forest/45">
                Légumes
              </p>
              <p className="font-semibold text-forest/80">
                {vegetableNames.length ? vegetableNames.join(", ") : "Légumes de saison"} · inclus
              </p>
            </div>
            <div>
              <p className="text-[0.7rem] font-bold uppercase tracking-wider text-forest/45">
                Suppléments
              </p>
              {priced.supplements.length === 0 ? (
                <p className="text-forest/50">Aucun</p>
              ) : (
                <ul className="space-y-0.5">
                  {priced.supplements.map((s) => (
                    <li key={s.supplementId} className="flex justify-between gap-2 text-forest/80">
                      <span>
                        {s.quantity} × {s.name}
                      </span>
                      <span className="font-semibold">{formatDh(s.lineTotalCents)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-forest/10 pt-3">
              <span className="text-xs font-bold uppercase tracking-wider text-forest/55">
                Quantité
              </span>
              <div className="inline-flex items-center rounded-full border border-forest/15 bg-cream-50">
                <button
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, quantity: Math.max(1, d.quantity - 1) }))}
                  disabled={draft.quantity <= 1}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-forest disabled:opacity-30"
                  aria-label="Diminuer la quantité"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-7 text-center font-extrabold text-forest">{draft.quantity}</span>
                <button
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, quantity: Math.min(99, d.quantity + 1) }))}
                  disabled={draft.quantity >= 99}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-forest disabled:opacity-30"
                  aria-label="Augmenter la quantité"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-baseline justify-between rounded-2xl bg-cream px-4 py-3">
              <div>
                <p className="text-[0.7rem] font-bold uppercase tracking-wider text-forest/50">
                  {draft.quantity > 1 ? `${draft.quantity} plats` : "Prix du plat"}
                </p>
                {draft.quantity > 1 && (
                  <p className="text-xs text-forest/55">{formatDh(priced.unitPriceCents)} / plat</p>
                )}
              </div>
              <p className="text-2xl font-black text-forest">
                {formatDh(priced.error ? priced.unitPriceCents * draft.quantity : priced.lineTotalCents)}
              </p>
            </div>

            {priced.error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {priced.error}
              </p>
            )}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={Boolean(priced.error)}
              className={cn("w-full py-3.5 text-base", isEditing ? "btn-dark" : "btn-primary")}
            >
              {isEditing ? (
                <>
                  <CheckCircle2 className="h-5 w-5" /> Mettre à jour le plat
                </>
              ) : (
                <>
                  <ShoppingBag className="h-5 w-5" /> Ajouter au panier
                </>
              )}
            </button>

            {added && (
              <p
                role="status"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4" /> Plat ajouté au panier
              </p>
            )}

            {isEditing && (
              <button
                type="button"
                onClick={cancelEditing}
                className="w-full text-center text-xs font-bold text-forest/60 underline underline-offset-2 hover:text-forest"
              >
                Annuler la modification
              </button>
            )}

            <p className="text-center text-[0.7rem] leading-relaxed text-forest/50">
              Ajoute ensuite autant de plats que tu veux au panier, puis choisis ta zone, ta date et
              ton créneau au moment de commander.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
