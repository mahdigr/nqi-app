import { cache } from "react";
import { prisma } from "@/lib/db";
import type { Catalog } from "@/lib/pricing";
import { toPublicSite, type PublicSite } from "@/lib/public-site";
import type {
  Carb,
  DeliveryZone,
  FaqItem,
  Offer,
  OfferPreset,
  Protein,
  Settings,
  Supplement,
  Vegetable,
} from "@/generated/prisma/client";

export type OfferWithPresets = Offer & { presets: OfferPreset[] };

export type SiteData = {
  settings: Settings;
  content: Record<string, { valueFr: string; imageUrl: string | null }>;
  faqs: FaqItem[];
  proteins: Protein[];
  carbs: Carb[];
  vegetables: Vegetable[];
  supplements: Supplement[];
  offers: OfferWithPresets[];
  zones: DeliveryZone[];
  catalog: Catalog;
};

const byOrder = [{ sortOrder: "asc" as const }, { id: "asc" as const }];

/** Charge tout le contenu public éditable (carte, offres, zones, textes, FAQ). */
export async function getSiteData(): Promise<SiteData> {
  const [settings, blocks, faqs, proteins, carbs, vegetables, supplements, offers, zones] =
    await Promise.all([
      prisma.settings.findUnique({ where: { id: 1 } }),
      prisma.contentBlock.findMany(),
      prisma.faqItem.findMany({ where: { isActive: true }, orderBy: byOrder }),
      prisma.protein.findMany({ where: { isActive: true, archivedAt: null }, orderBy: byOrder }),
      prisma.carb.findMany({ where: { isActive: true, archivedAt: null }, orderBy: byOrder }),
      prisma.vegetable.findMany({ where: { isActive: true, archivedAt: null }, orderBy: byOrder }),
      prisma.supplement.findMany({ where: { isActive: true, archivedAt: null }, orderBy: byOrder }),
      prisma.offer.findMany({
        where: { isActive: true, archivedAt: null },
        include: { presets: { orderBy: { sortOrder: "asc" } } },
        orderBy: byOrder,
      }),
      prisma.deliveryZone.findMany({ where: { isActive: true }, orderBy: byOrder }),
    ]);

  if (!settings) {
    throw new Error("Réglages absents : lancez « npm run db:seed » pour initialiser la base.");
  }

  const content: SiteData["content"] = {};
  for (const b of blocks) {
    content[b.key] = { valueFr: b.valueFr ?? "", imageUrl: b.imageUrl };
  }

  const catalog: Catalog = {
    basePriceCents: settings.basePriceCents,
    maxSupplements: settings.maxSupplements,
    proteins: proteins.map((p) => ({
      id: p.id,
      nameFr: p.nameFr,
      family: p.family,
      priceDeltaCents: p.priceDeltaCents,
    })),
    carbs: carbs.map((c) => ({
      id: c.id,
      nameFr: c.nameFr,
      priceDeltaCents: c.priceDeltaCents,
      isNoStarch: c.isNoStarch,
    })),
    supplements: supplements.map((s) => ({
      id: s.id,
      nameFr: s.nameFr,
      priceCents: s.priceCents,
    })),
    offers: offers.map((o) => ({
      id: o.id,
      titleFr: o.titleFr,
      mealCount: o.mealCount,
      priceMode: o.priceMode,
      priceCents: o.priceCents,
      includesDelivery: o.includesDelivery,
      presets: o.presets.map((p) => ({ family: p.family, count: p.count })),
    })),
    zones: zones.map((z) => ({
      id: z.id,
      name: z.name,
      feeCents: z.feeCents,
      freeFromMeals: z.freeFromMeals,
    })),
  };

  return {
    settings,
    content,
    faqs,
    proteins,
    carbs,
    vegetables,
    supplements,
    offers,
    zones,
    catalog,
  };
}

/** Version sérialisable pour les composants clients, mémoïsée le temps d'une requête. */
export const getPublicSite = cache(async (): Promise<PublicSite> =>
  toPublicSite(await getSiteData()),
);
