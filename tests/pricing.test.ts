import { describe, expect, it } from "vitest";
import {
  buildPackLines,
  computeTotals,
  estimatePackPriceCents,
  evaluateOffer,
  priceLine,
  type Catalog,
  type CartLineInput,
} from "../src/lib/pricing";

const catalog: Catalog = {
  basePriceCents: 4000,
  maxSupplements: 4,
  proteins: [
    { id: "poulet", nameFr: "Poulet herbes & citron", family: "Poulet", priceDeltaCents: 0 },
    { id: "cheval", nameFr: "Cheval haché", family: "Cheval", priceDeltaCents: 0 },
    { id: "boeuf", nameFr: "Bœuf haché", family: "Bœuf", priceDeltaCents: 1500 },
  ],
  carbs: [
    { id: "riz", nameFr: "Riz aux herbes", priceDeltaCents: 0, isNoStarch: false },
    { id: "pdts", nameFr: "Pommes de terre paprika & ail", priceDeltaCents: 0, isNoStarch: false },
    { id: "sans", nameFr: "Sans féculent", priceDeltaCents: 0, isNoStarch: true },
  ],
  supplements: [
    { id: "s-poulet", nameFr: "Supplément poulet", priceCents: 1000 },
    { id: "s-boeuf", nameFr: "Supplément bœuf", priceCents: 1500 },
    { id: "s-riz", nameFr: "Supplément riz", priceCents: 500 },
  ],
  offers: [
    {
      id: "decouverte",
      titleFr: "Offre Découverte",
      mealCount: 3,
      priceMode: "FORFAIT",
      priceCents: 16500,
      includesDelivery: false,
      presets: [
        { family: "Poulet", count: 2 },
        { family: "Bœuf", count: 1 },
      ],
    },
    {
      id: "semaine",
      titleFr: "Menu de la semaine",
      mealCount: 5,
      priceMode: "FORFAIT",
      priceCents: 25900,
      includesDelivery: true,
      presets: [
        { family: "Poulet", count: 2 },
        { family: "Cheval", count: 2 },
        { family: "Bœuf", count: 1 },
      ],
    },
    {
      id: "calcule",
      titleFr: "Offre calculée",
      mealCount: 2,
      priceMode: "CALCULE",
      priceCents: null,
      includesDelivery: false,
    },
  ],
  zones: [
    { id: "z1", name: "0 – 3 km", feeCents: 1000, freeFromMeals: null },
    { id: "z2", name: "3 – 6 km", feeCents: 1500, freeFromMeals: 10 },
  ],
};

const line = (over: Partial<CartLineInput> = {}): CartLineInput => ({
  key: "k1",
  proteinId: "poulet",
  carbId: "riz",
  supplements: [],
  quantity: 1,
  ...over,
});

describe("priceLine", () => {
  it("prix de base : 40 DH pour poulet + riz", () => {
    const p = priceLine(catalog, line());
    expect(p.error).toBeNull();
    expect(p.unitPriceCents).toBe(4000);
    expect(p.lineTotalCents).toBe(4000);
  });

  it("bœuf ajoute 15 DH", () => {
    const p = priceLine(catalog, line({ proteinId: "boeuf" }));
    expect(p.unitPriceCents).toBe(5500);
  });

  it("sans féculent est signalé et ne change pas le prix", () => {
    const p = priceLine(catalog, line({ carbId: "sans" }));
    expect(p.error).toBeNull();
    expect(p.noStarch).toBe(true);
    expect(p.unitPriceCents).toBe(4000);
    expect(p.carb?.isNoStarch).toBe(true);
  });

  it("additionne les suppléments avec quantité et multiplie par la quantité de plats", () => {
    const p = priceLine(
      catalog,
      line({
        proteinId: "boeuf",
        carbId: "sans",
        supplements: [
          { supplementId: "s-poulet", quantity: 1 },
          { supplementId: "s-riz", quantity: 2 },
        ],
        quantity: 3,
      }),
    );
    expect(p.error).toBeNull();
    expect(p.supplementsCents).toBe(2000);
    expect(p.unitPriceCents).toBe(5500 + 2000);
    expect(p.lineTotalCents).toBe(7500 * 3);
  });

  it("refuse plus de 4 suppléments par plat", () => {
    const p = priceLine(
      catalog,
      line({
        supplements: [
          { supplementId: "s-riz", quantity: 3 },
          { supplementId: "s-poulet", quantity: 2 },
        ],
      }),
    );
    expect(p.error).toBe("Maximum 4 suppléments par plat");
    expect(p.lineTotalCents).toBe(0);
  });

  it("refuse un élément inconnu (supprimé ou masqué)", () => {
    expect(priceLine(catalog, line({ proteinId: "inconnu" })).error).toBe(
      "Cette protéine n'est plus disponible",
    );
    expect(priceLine(catalog, line({ carbId: "inconnu" })).error).toBe(
      "Cet accompagnement n'est plus disponible",
    );
    expect(priceLine(catalog, line({ supplements: [{ supplementId: "x", quantity: 1 }] })).error).toBe(
      "Un supplément n'est plus disponible",
    );
  });

  it("refuse une quantité invalide", () => {
    expect(priceLine(catalog, line({ quantity: 0 })).error).toBe("Quantité invalide");
  });
});

describe("evaluateOffer", () => {
  it("applique une offre forfaitaire au bon nombre de repas", () => {
    const ev = evaluateOffer(catalog.offers[0], 3, false);
    expect(ev.applies).toBe(true);
    expect(ev.message).toBeNull();
  });

  it("explique pourquoi l'offre ne s'applique pas", () => {
    const ev = evaluateOffer(catalog.offers[0], 2, false);
    expect(ev.applies).toBe(false);
    expect(ev.message).toContain("3 repas");
    expect(ev.message).toContain("2");
  });
});

describe("computeTotals", () => {
  it("sans offre : somme des plats + livraison de la zone", () => {
    const t = computeTotals(
      catalog,
      [line({ proteinId: "poulet" }), line({ key: "k2", proteinId: "boeuf", quantity: 2 })],
      { zoneId: "z1" },
    );
    expect(t.mealCount).toBe(3);
    expect(t.regularCents).toBe(4000 + 11000);
    expect(t.subtotalCents).toBe(15000);
    expect(t.discountCents).toBe(0);
    expect(t.deliveryFeeCents).toBe(1000);
    expect(t.totalCents).toBe(16000);
    expect(t.canCheckout).toBe(true);
  });

  it("offre forfaitaire : le prix du pack remplace la carte, les suppléments restent en plus", () => {
    const t = computeTotals(
      catalog,
      [
        line({ key: "a", supplements: [{ supplementId: "s-riz", quantity: 1 }] }),
        line({ key: "b" }),
        line({ key: "c", proteinId: "boeuf" }),
      ],
      { offerId: "decouverte", zoneId: "z1" },
    );
    expect(t.offerApplied).toBe(true);
    expect(t.offerPackCents).toBe(16500);
    expect(t.regularCents).toBe(4000 + 500 + 4000 + 5500);
    expect(t.subtotalCents).toBe(16500 + 500);
    expect(t.discountCents).toBe(14000 - 17000);
    expect(t.deliveryFeeCents).toBe(1000);
    expect(t.totalCents).toBe(18000);
    expect(t.canCheckout).toBe(true);
  });

  it("offre avec livraison incluse : livraison offerte", () => {
    const lines = [
      line({ key: "a" }),
      line({ key: "b" }),
      line({ key: "c", proteinId: "cheval" }),
      line({ key: "d", proteinId: "cheval" }),
      line({ key: "e", proteinId: "boeuf" }),
    ];
    const t = computeTotals(catalog, lines, { offerId: "semaine", zoneId: "z1" });
    expect(t.offerApplied).toBe(true);
    expect(t.deliveryFeeCents).toBe(0);
    expect(t.deliveryIsFree).toBe(true);
    expect(t.totalCents).toBe(25900);
  });

  it("offre sélectionnée mais mauvais nombre de repas : bloquant, prix carte", () => {
    const t = computeTotals(catalog, [line(), line({ key: "b" })], {
      offerId: "decouverte",
      zoneId: "z1",
    });
    expect(t.offerApplied).toBe(false);
    expect(t.offerMessage).toContain("3 repas");
    expect(t.subtotalCents).toBe(8000);
    expect(t.canCheckout).toBe(false);
  });

  it("livraison offerte à partir de freeFromMeals", () => {
    const lines = Array.from({ length: 10 }, (_, i) => line({ key: `k${i}` }));
    const t = computeTotals(catalog, lines, { zoneId: "z2" });
    expect(t.deliveryFeeCents).toBe(0);
    expect(t.totalCents).toBe(40000);
  });

  it("offre calculée : somme des plats + livraison de la zone", () => {
    const withCalcule: Catalog = {
      ...catalog,
      offers: [
        ...catalog.offers,
        {
          id: "decouverte-calcule",
          titleFr: "Offre Découverte calculée",
          mealCount: 3,
          priceMode: "CALCULE",
          priceCents: null,
          includesDelivery: false,
          presets: [
            { family: "Poulet", count: 2 },
            { family: "Bœuf", count: 1 },
          ],
        },
      ],
    };
    const t = computeTotals(
      withCalcule,
      [
        line({ key: "a", proteinId: "poulet" }),
        line({ key: "b", proteinId: "poulet" }),
        line({ key: "c", proteinId: "boeuf" }),
      ],
      { offerId: "decouverte-calcule", zoneId: "z1" },
    );
    expect(t.offerApplied).toBe(true);
    expect(t.offerPackCents).toBe(13500);
    expect(t.subtotalCents).toBe(13500);
    expect(t.discountCents).toBe(0);
    expect(t.deliveryFeeCents).toBe(1000);
    expect(t.totalCents).toBe(14500);
    expect(t.canCheckout).toBe(true);
  });

  it("sans zone : total inconnu et commande bloquée", () => {
    const t = computeTotals(catalog, [line()]);
    expect(t.deliveryFeeCents).toBeNull();
    expect(t.totalCents).toBeNull();
    expect(t.canCheckout).toBe(false);
  });

  it("panier avec une ligne en erreur : messages et blocage", () => {
    const t = computeTotals(catalog, [line(), line({ key: "k2", proteinId: "supprime" })], {
      zoneId: "z1",
    });
    expect(t.hasErrors).toBe(true);
    expect(t.errorMessages[0]).toBe("Plat 2 : Cette protéine n'est plus disponible");
    expect(t.canCheckout).toBe(false);
  });
});

describe("estimatePackPriceCents", () => {
  it("offre forfaitaire : son prix fixe", () => {
    expect(estimatePackPriceCents(catalog, catalog.offers[0])).toBe(16500);
  });

  it("offre calculée : composition par défaut au prix de la carte (bœuf +15 DH)", () => {
    const decouverte = { ...catalog.offers[0], priceMode: "CALCULE" as const, priceCents: null };
    expect(estimatePackPriceCents(catalog, decouverte)).toBe(13500);
    const semaine = {
      ...catalog.offers[1],
      priceMode: "CALCULE" as const,
      priceCents: null,
      includesDelivery: false,
    };
    expect(estimatePackPriceCents(catalog, semaine)).toBe(21500);
  });
});

describe("buildPackLines", () => {
  it("compose 2 poulet + 1 bœuf pour l'offre Découverte", () => {
    let n = 0;
    const lines = buildPackLines(catalog, catalog.offers[0], () => `k${++n}`);
    expect(lines).not.toBeNull();
    expect(lines!.map((l) => l.proteinId)).toEqual(["poulet", "poulet", "boeuf"]);
    expect(lines!.every((l) => l.carbId === "riz")).toBe(true);
  });

  it("renvoie null si une famille de protéines a disparu du catalogue", () => {
    const slim = { ...catalog, proteins: catalog.proteins.filter((p) => p.family !== "Bœuf") };
    expect(buildPackLines(slim, catalog.offers[0], () => "k")).toBeNull();
  });
});
