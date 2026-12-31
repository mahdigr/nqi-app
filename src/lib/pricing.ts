/**
 * Règles de prix NQI — module pur, partagé navigateur / serveur / tests.
 * Aucun prix n'est écrit ici : tout arrive via le catalogue (base de données).
 *
 * Plat = 1 protéine + 1 accompagnement (ou « sans féculent ») + légumes inclus
 *      + jusqu'à `maxSupplements` suppléments.
 * Offre = forfait (prix fixe pour N repas, suppléments en plus) ou calculé (somme des plats).
 * Livraison = frais de la zone, ajoutés au total (offerts si l'offre ou la zone le prévoit).
 */

export type PricingProtein = {
  id: string;
  nameFr: string;
  family: string;
  priceDeltaCents: number;
};

export type PricingCarb = {
  id: string;
  nameFr: string;
  priceDeltaCents: number;
  isNoStarch: boolean;
};

export type PricingSupplement = {
  id: string;
  nameFr: string;
  priceCents: number;
};

export type PricingOffer = {
  id: string;
  titleFr: string;
  mealCount: number;
  priceMode: "FORFAIT" | "CALCULE";
  priceCents: number | null;
  includesDelivery: boolean;
  presets?: { family: string; count: number }[];
};

export type PricingZone = {
  id: string;
  name: string;
  feeCents: number;
  freeFromMeals: number | null;
};

export type Catalog = {
  basePriceCents: number;
  maxSupplements: number;
  proteins: PricingProtein[];
  carbs: PricingCarb[];
  supplements: PricingSupplement[];
  offers: PricingOffer[];
  zones: PricingZone[];
};

export type CartLineInput = {
  key: string;
  proteinId: string;
  carbId: string;
  supplements: { supplementId: string; quantity: number }[];
  quantity: number;
};

export type PricedSupplement = {
  supplementId: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
};

export type PricedLine = {
  line: CartLineInput;
  protein: PricingProtein | null;
  carb: PricingCarb | null;
  noStarch: boolean;
  basePriceCents: number;
  proteinDeltaCents: number;
  carbDeltaCents: number;
  supplements: PricedSupplement[];
  supplementsCents: number;
  /** Prix d'un plat : base + delta protéine + delta accompagnement + suppléments. */
  unitPriceCents: number;
  lineTotalCents: number;
  error: string | null;
};

const isPositiveInt = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 1;

export function priceLine(catalog: Catalog, line: CartLineInput): PricedLine {
  let error: string | null = null;

  const protein = catalog.proteins.find((p) => p.id === line.proteinId) ?? null;
  const carb = catalog.carbs.find((c) => c.id === line.carbId) ?? null;
  const noStarch = carb?.isNoStarch ?? false;

  const supplements: PricedSupplement[] = [];
  let supplementsError: string | null = null;
  const seen = new Set<string>();
  let supplementQty = 0;

  for (const s of line.supplements ?? []) {
    if (seen.has(s.supplementId)) {
      supplementsError = "Un supplément est en double";
      continue;
    }
    seen.add(s.supplementId);
    const found = catalog.supplements.find((x) => x.id === s.supplementId) ?? null;
    if (!found) {
      supplementsError = "Un supplément n'est plus disponible";
      continue;
    }
    if (!isPositiveInt(s.quantity) || s.quantity > 20) {
      supplementsError = "Quantité de supplément invalide";
      continue;
    }
    supplementQty += s.quantity;
    supplements.push({
      supplementId: found.id,
      name: found.nameFr,
      unitPriceCents: found.priceCents,
      quantity: s.quantity,
      lineTotalCents: found.priceCents * s.quantity,
    });
  }

  if (!isPositiveInt(line.quantity) || line.quantity > 99) {
    error = "Quantité invalide";
  } else if (!protein) {
    error = line.proteinId ? "Cette protéine n'est plus disponible" : "Choisissez une protéine";
  } else if (!carb) {
    error = line.carbId
      ? "Cet accompagnement n'est plus disponible"
      : "Choisissez un accompagnement (ou « sans féculent »)";
  } else if (supplementsError) {
    error = supplementsError;
  } else if (supplementQty > catalog.maxSupplements) {
    error = `Maximum ${catalog.maxSupplements} suppléments par plat`;
  }

  const basePriceCents = catalog.basePriceCents;
  const proteinDeltaCents = protein?.priceDeltaCents ?? 0;
  const carbDeltaCents = carb?.priceDeltaCents ?? 0;
  const supplementsCents = supplements.reduce((sum, s) => sum + s.lineTotalCents, 0);
  const unitPriceCents = basePriceCents + proteinDeltaCents + carbDeltaCents + supplementsCents;
  const lineTotalCents = error ? 0 : unitPriceCents * line.quantity;

  return {
    line,
    protein,
    carb,
    noStarch,
    basePriceCents,
    proteinDeltaCents,
    carbDeltaCents,
    supplements,
    supplementsCents,
    unitPriceCents,
    lineTotalCents,
    error,
  };
}

export type OfferEvaluation = {
  offer: PricingOffer | null;
  applies: boolean;
  message: string | null;
};

/**
 * Prix « à partir de » d'une offre, affiché sur la page d'accueil et dans le SEO :
 *   - offre FORFAIT : son prix fixe ;
 *   - offre CALCULE : somme des plats de sa composition par défaut au prix de la carte
 *     (accompagnement par défaut, sans suppléments). La livraison reste ajoutée selon la zone.
 */
export function estimatePackPriceCents(
  catalog: Catalog,
  offer: Pick<PricingOffer, "priceMode" | "priceCents" | "presets" | "mealCount">,
): number | null {
  if (offer.priceMode === "FORFAIT" && offer.priceCents != null) return offer.priceCents;
  const presets = offer.presets ?? [];
  if (!presets.length) return null;
  const defaultCarb = catalog.carbs.find((c) => !c.isNoStarch) ?? catalog.carbs[0];
  if (!defaultCarb) return null;
  let total = 0;
  let count = 0;
  for (const preset of presets) {
    const candidates = catalog.proteins.filter((p) => p.family === preset.family);
    if (!candidates.length) return null;
    for (let i = 0; i < preset.count; i++) {
      const protein = candidates[i % candidates.length];
      total += catalog.basePriceCents + protein.priceDeltaCents + defaultCarb.priceDeltaCents;
      count++;
    }
  }
  return count === offer.mealCount ? total : null;
}

export function evaluateOffer(
  offer: PricingOffer | null | undefined,
  mealCount: number,
  hasLineErrors: boolean,
): OfferEvaluation {
  if (!offer) return { offer: null, applies: false, message: null };
  if (hasLineErrors) {
    return { offer, applies: false, message: "Corrigez le panier avant d'appliquer l'offre." };
  }
  if (mealCount !== offer.mealCount) {
    return {
      offer,
      applies: false,
      message: `L'offre « ${offer.titleFr} » s'applique à ${offer.mealCount} repas (panier actuel : ${mealCount}).`,
    };
  }
  if (offer.priceMode === "FORFAIT" && (offer.priceCents == null || offer.priceCents < 0)) {
    return { offer, applies: false, message: "Le prix de cette offre n'est pas défini." };
  }
  return { offer, applies: true, message: null };
}

export type Totals = {
  lines: PricedLine[];
  mealCount: number;
  /** Somme des plats au prix de la carte (suppléments compris). */
  regularCents: number;
  mealsRegularCents: number;
  supplementsCents: number;
  offer: PricingOffer | null;
  offerApplied: boolean;
  offerMessage: string | null;
  /** Prix du pack quand une offre s'applique : forfait, ou somme des plats hors suppléments (offre calculée). */
  offerPackCents: number | null;
  /** Sous-total après offre, hors livraison. */
  subtotalCents: number;
  /** regularCents - subtotalCents (peut être négatif si le forfait dépasse la carte). */
  discountCents: number;
  /** Frais de livraison ; null si aucune zone choisie. */
  deliveryFeeCents: number | null;
  deliveryIsFree: boolean;
  totalCents: number | null;
  hasErrors: boolean;
  /** Messages bloquants (plats) — n'inclut pas offerMessage. */
  errorMessages: string[];
  /** Vrai si la commande peut être envoyée au serveur. */
  canCheckout: boolean;
};

export function computeTotals(
  catalog: Catalog,
  lines: CartLineInput[],
  opts: { offerId?: string | null; zoneId?: string | null } = {},
): Totals {
  const priced = lines.map((l) => priceLine(catalog, l));
  const errorMessages: string[] = [];
  priced.forEach((p, i) => {
    if (p.error) errorMessages.push(`Plat ${i + 1} : ${p.error}`);
  });
  const hasErrors = errorMessages.length > 0;
  const mealCount = priced.reduce((sum, p) => sum + (isPositiveInt(p.line.quantity) ? p.line.quantity : 0), 0);
  const regularCents = priced.reduce((sum, p) => sum + p.lineTotalCents, 0);
  const supplementsCents = priced.reduce(
    (sum, p) => sum + p.supplementsCents * (isPositiveInt(p.line.quantity) ? p.line.quantity : 0),
    0,
  );
  const mealsRegularCents = regularCents - supplementsCents;

  const selectedOffer =
    opts.offerId ? (catalog.offers.find((o) => o.id === opts.offerId) ?? null) : null;
  const evaluation = evaluateOffer(selectedOffer, mealCount, hasErrors);
  const offerApplied = evaluation.applies;
  const offer = evaluation.offer;

  let offerPackCents: number | null = null;
  let subtotalCents = regularCents;
  if (offerApplied && offer) {
    if (offer.priceMode === "FORFAIT" && offer.priceCents != null) {
      offerPackCents = offer.priceCents;
      subtotalCents = offer.priceCents + supplementsCents;
    } else {
      // Offre calculée : somme des plats au prix de la carte (suppléments compris).
      offerPackCents = mealsRegularCents;
      subtotalCents = regularCents;
    }
  }
  const discountCents = regularCents - subtotalCents;

  const zone = opts.zoneId ? (catalog.zones.find((z) => z.id === opts.zoneId) ?? null) : null;
  let deliveryFeeCents: number | null = null;
  let deliveryIsFree = false;
  if (zone) {
    if (offerApplied && offer?.includesDelivery) {
      deliveryFeeCents = 0;
      deliveryIsFree = true;
    } else if (zone.freeFromMeals != null && mealCount >= zone.freeFromMeals) {
      deliveryFeeCents = 0;
      deliveryIsFree = true;
    } else {
      deliveryFeeCents = zone.feeCents;
    }
  }

  const totalCents =
    !hasErrors && deliveryFeeCents !== null ? subtotalCents + deliveryFeeCents : null;

  const canCheckout =
    !hasErrors &&
    evaluation.message === null &&
    lines.length > 0 &&
    deliveryFeeCents !== null &&
    totalCents !== null;

  return {
    lines: priced,
    mealCount,
    regularCents,
    mealsRegularCents,
    supplementsCents,
    offer: offer ?? null,
    offerApplied,
    offerMessage: evaluation.message,
    offerPackCents,
    subtotalCents,
    discountCents,
    deliveryFeeCents,
    deliveryIsFree,
    totalCents,
    hasErrors,
    errorMessages,
    canCheckout,
  };
}

/**
 * Construit les lignes par défaut d'une offre (pack) à partir de ses presets
 * (ex. 2 poulet + 1 bœuf). Renvoie null si le catalogue ne permet pas de composer le pack.
 */
export function buildPackLines(
  catalog: Catalog,
  offer: PricingOffer,
  makeKey: () => string,
): CartLineInput[] | null {
  const presets = offer.presets ?? [];
  if (!presets.length) return null;
  const defaultCarb = catalog.carbs.find((c) => !c.isNoStarch) ?? catalog.carbs[0];
  if (!defaultCarb) return null;
  const lines: CartLineInput[] = [];
  for (const preset of presets) {
    const candidates = catalog.proteins.filter((p) => p.family === preset.family);
    if (!candidates.length) return null;
    for (let i = 0; i < preset.count; i++) {
      const protein = candidates[i % candidates.length];
      lines.push({
        key: makeKey(),
        proteinId: protein.id,
        carbId: defaultCarb.id,
        supplements: [],
        quantity: 1,
      });
    }
  }
  return lines.length === offer.mealCount ? lines : null;
}
