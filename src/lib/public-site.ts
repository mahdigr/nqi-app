/**
 * Version « publique » et sérialisable des données du site
 * (transmise aux composants clients : pas de Date, pas de JsonValue).
 */
import type { SiteData } from "@/server/catalog";
import type { Catalog } from "@/lib/pricing";

export type PublicContent = Record<string, { valueFr: string; imageUrl: string | null }>;

export type PublicProtein = {
  id: string;
  family: string;
  nameFr: string;
  descriptionFr: string;
  imageUrl: string | null;
  priceDeltaCents: number;
  sortOrder: number;
};

export type PublicCarb = {
  id: string;
  nameFr: string;
  descriptionFr: string;
  imageUrl: string | null;
  priceDeltaCents: number;
  isNoStarch: boolean;
  sortOrder: number;
};

export type PublicVegetable = { id: string; nameFr: string };

export type PublicSupplement = {
  id: string;
  nameFr: string;
  descriptionFr: string;
  imageUrl: string | null;
  priceCents: number;
  sortOrder: number;
};

export type PublicOffer = {
  id: string;
  slug: string;
  titleFr: string;
  subtitleFr: string;
  badge: string;
  bullets: string[];
  mealCount: number;
  priceMode: "FORFAIT" | "CALCULE";
  priceCents: number | null;
  includesDelivery: boolean;
  reservationNote: string;
  imageUrl: string | null;
  sortOrder: number;
  presets: { family: string; count: number }[];
};

export type PublicZone = {
  id: string;
  name: string;
  feeCents: number;
  freeFromMeals: number | null;
  note: string;
  sortOrder: number;
};

export type PublicFaq = { id: string; questionFr: string; answerFr: string };

export type PublicSettings = {
  basePriceCents: number;
  maxSupplements: number;
  cutoffMidi: string;
  cutoffSoir: string;
  acceptingOrders: boolean;
  currency: string;
  instagramHandle: string;
  whatsappPublic: string;
  deliveryNote: string;
};

export type PublicSite = {
  settings: PublicSettings;
  content: PublicContent;
  proteins: PublicProtein[];
  carbs: PublicCarb[];
  vegetables: PublicVegetable[];
  supplements: PublicSupplement[];
  offers: PublicOffer[];
  zones: PublicZone[];
  faqs: PublicFaq[];
  catalog: Catalog;
};

function toStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

export function toPublicSite(site: SiteData): PublicSite {
  const { settings } = site;
  return {
    settings: {
      basePriceCents: settings.basePriceCents,
      maxSupplements: settings.maxSupplements,
      cutoffMidi: settings.cutoffMidi,
      cutoffSoir: settings.cutoffSoir,
      acceptingOrders: settings.acceptingOrders,
      currency: settings.currency,
      instagramHandle: settings.instagramHandle ?? "",
      whatsappPublic: settings.whatsappPublic ?? "",
      deliveryNote: settings.deliveryNote ?? "",
    },
    content: site.content,
    proteins: site.proteins.map((p) => ({
      id: p.id,
      family: p.family,
      nameFr: p.nameFr,
      descriptionFr: p.descriptionFr ?? "",
      imageUrl: p.imageUrl,
      priceDeltaCents: p.priceDeltaCents,
      sortOrder: p.sortOrder,
    })),
    carbs: site.carbs.map((c) => ({
      id: c.id,
      nameFr: c.nameFr,
      descriptionFr: c.descriptionFr ?? "",
      imageUrl: c.imageUrl,
      priceDeltaCents: c.priceDeltaCents,
      isNoStarch: c.isNoStarch,
      sortOrder: c.sortOrder,
    })),
    vegetables: site.vegetables.map((v) => ({ id: v.id, nameFr: v.nameFr })),
    supplements: site.supplements.map((s) => ({
      id: s.id,
      nameFr: s.nameFr,
      descriptionFr: s.descriptionFr ?? "",
      imageUrl: s.imageUrl,
      priceCents: s.priceCents,
      sortOrder: s.sortOrder,
    })),
    offers: site.offers.map((o) => ({
      id: o.id,
      slug: o.slug,
      titleFr: o.titleFr,
      subtitleFr: o.subtitleFr ?? "",
      badge: o.badge ?? "",
      bullets: toStrings(o.bullets),
      mealCount: o.mealCount,
      priceMode: o.priceMode,
      priceCents: o.priceCents,
      includesDelivery: o.includesDelivery,
      reservationNote: o.reservationNote ?? "",
      imageUrl: o.imageUrl,
      sortOrder: o.sortOrder,
      presets: o.presets.map((p) => ({ family: p.family, count: p.count })),
    })),
    zones: site.zones.map((z) => ({
      id: z.id,
      name: z.name,
      feeCents: z.feeCents,
      freeFromMeals: z.freeFromMeals,
      note: z.note ?? "",
      sortOrder: z.sortOrder,
    })),
    faqs: site.faqs.map((f) => ({ id: f.id, questionFr: f.questionFr, answerFr: f.answerFr })),
    catalog: site.catalog,
  };
}

/** Raccourci : contenu éditable avec repli. */
export function c(site: { content: PublicContent }, key: string, fallback = ""): string {
  return site.content[key]?.valueFr || fallback;
}
