"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/server/auth";
import { makeSlug, parsePresetsText, str } from "@/server/admin";
import { linesToArray } from "@/lib/utils";
import {
  carbSchema,
  contentSchema,
  faqSchema,
  hhmmField,
  offerSchema,
  proteinSchema,
  recipientSchema,
  settingsSchema,
  supplementSchema,
  vegetableSchema,
  zoneSchema,
} from "@/lib/validation";
import { normalizeMoroccanPhone } from "@/lib/phone";
import type { ActionState } from "@/lib/admin-forms";

function firstIssue(err: { issues: { message: string }[] }): string {
  return err.issues[0]?.message ?? "Champs invalides.";
}

function refreshSite() {
  revalidatePath("/", "layout");
}
function refreshAdmin() {
  revalidatePath("/admin", "layout");
}

function logError(scope: string, e: unknown) {
  console.error(`[admin:${scope}]`, e);
}

// ---------------------------------------------------------------------------
// Carte : protéines, accompagnements, légumes, suppléments
// ---------------------------------------------------------------------------

export async function saveProtein(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = proteinSchema.safeParse({
    id: str(fd, "id") || undefined,
    family: str(fd, "family"),
    nameFr: str(fd, "nameFr"),
    descriptionFr: str(fd, "descriptionFr"),
    imageUrl: str(fd, "imageUrl"),
    priceDelta: str(fd, "priceDelta") || "0",
    isActive: fd.get("isActive") === "on",
    sortOrder: str(fd, "sortOrder") || "0",
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { id, priceDelta, ...rest } = parsed.data;
  const data = {
    family: rest.family,
    nameFr: rest.nameFr,
    descriptionFr: rest.descriptionFr || null,
    imageUrl: rest.imageUrl || null,
    priceDeltaCents: priceDelta,
    isActive: rest.isActive,
    sortOrder: rest.sortOrder,
  };
  try {
    if (id) {
      await prisma.protein.update({ where: { id }, data });
    } else {
      await prisma.protein.create({ data: { ...data, slug: makeSlug(rest.nameFr, "prot") } });
    }
    refreshSite();
    refreshAdmin();
    return { ok: true, success: id ? "Protéine mise à jour." : "Protéine ajoutée." };
  } catch (e) {
    logError("protein", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

export async function saveCarb(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = carbSchema.safeParse({
    id: str(fd, "id") || undefined,
    nameFr: str(fd, "nameFr"),
    descriptionFr: str(fd, "descriptionFr"),
    imageUrl: str(fd, "imageUrl"),
    priceDelta: str(fd, "priceDelta") || "0",
    isNoStarch: fd.get("isNoStarch") === "on",
    isActive: fd.get("isActive") === "on",
    sortOrder: str(fd, "sortOrder") || "0",
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { id, priceDelta, ...rest } = parsed.data;
  const data = {
    nameFr: rest.nameFr,
    descriptionFr: rest.descriptionFr || null,
    imageUrl: rest.imageUrl || null,
    priceDeltaCents: priceDelta,
    isNoStarch: rest.isNoStarch,
    isActive: rest.isActive,
    sortOrder: rest.sortOrder,
  };
  try {
    if (id) {
      await prisma.carb.update({ where: { id }, data });
    } else {
      await prisma.carb.create({ data: { ...data, slug: makeSlug(rest.nameFr, "accomp") } });
    }
    refreshSite();
    refreshAdmin();
    return { ok: true, success: id ? "Accompagnement mis à jour." : "Accompagnement ajouté." };
  } catch (e) {
    logError("carb", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

export async function saveVegetable(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = vegetableSchema.safeParse({
    id: str(fd, "id") || undefined,
    nameFr: str(fd, "nameFr"),
    imageUrl: str(fd, "imageUrl"),
    isActive: fd.get("isActive") === "on",
    sortOrder: str(fd, "sortOrder") || "0",
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { id, ...rest } = parsed.data;
  const data = {
    nameFr: rest.nameFr,
    imageUrl: rest.imageUrl || null,
    isActive: rest.isActive,
    sortOrder: rest.sortOrder,
  };
  try {
    if (id) {
      await prisma.vegetable.update({ where: { id }, data });
    } else {
      await prisma.vegetable.create({ data: { ...data, slug: makeSlug(rest.nameFr, "legume") } });
    }
    refreshSite();
    refreshAdmin();
    return { ok: true, success: id ? "Légume mis à jour." : "Légume ajouté." };
  } catch (e) {
    logError("vegetable", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

export async function saveSupplement(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = supplementSchema.safeParse({
    id: str(fd, "id") || undefined,
    nameFr: str(fd, "nameFr"),
    descriptionFr: str(fd, "descriptionFr"),
    imageUrl: str(fd, "imageUrl"),
    price: str(fd, "price"),
    isActive: fd.get("isActive") === "on",
    sortOrder: str(fd, "sortOrder") || "0",
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { id, price, ...rest } = parsed.data;
  const data = {
    nameFr: rest.nameFr,
    descriptionFr: rest.descriptionFr || null,
    imageUrl: rest.imageUrl || null,
    priceCents: price,
    isActive: rest.isActive,
    sortOrder: rest.sortOrder,
  };
  try {
    if (id) {
      await prisma.supplement.update({ where: { id }, data });
    } else {
      await prisma.supplement.create({ data: { ...data, slug: makeSlug(rest.nameFr, "supp") } });
    }
    refreshSite();
    refreshAdmin();
    return { ok: true, success: id ? "Supplément mis à jour." : "Supplément ajouté." };
  } catch (e) {
    logError("supplement", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

/** Suppression douce (archivage) ou restauration d'un élément de la carte / d'une offre. */
export async function archiveMenuItem(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const kind = str(fd, "kind");
  const id = str(fd, "id");
  const restore = str(fd, "mode") === "restore";
  const data = restore
    ? { archivedAt: null, isActive: true }
    : { archivedAt: new Date(), isActive: false };
  try {
    if (kind === "protein") await prisma.protein.update({ where: { id }, data });
    else if (kind === "carb") await prisma.carb.update({ where: { id }, data });
    else if (kind === "vegetable") await prisma.vegetable.update({ where: { id }, data });
    else if (kind === "supplement") await prisma.supplement.update({ where: { id }, data });
    else if (kind === "offer") await prisma.offer.update({ where: { id }, data });
    else return { ok: false, error: "Type d'élément inconnu." };

    refreshSite();
    refreshAdmin();
    return {
      ok: true,
      success: restore
        ? "Élément restauré et visible sur le site."
        : "Élément supprimé de la carte. Les commandes passées restent inchangées.",
    };
  } catch (e) {
    logError("archive", e);
    return { ok: false, error: "Opération impossible." };
  }
}

// ---------------------------------------------------------------------------
// Offres
// ---------------------------------------------------------------------------

export async function saveOffer(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const presets = parsePresetsText(str(fd, "presetsText"));
  if (presets === null) {
    return {
      ok: false,
      error: "Composition invalide : une famille par ligne, par exemple « Poulet: 2 ».",
    };
  }
  const parsed = offerSchema.safeParse({
    id: str(fd, "id") || undefined,
    titleFr: str(fd, "titleFr"),
    subtitleFr: str(fd, "subtitleFr"),
    badge: str(fd, "badge"),
    bulletsText: str(fd, "bulletsText"),
    mealCount: str(fd, "mealCount"),
    priceMode: str(fd, "priceMode") || "CALCULE",
    price: str(fd, "price"),
    includesDelivery: fd.get("includesDelivery") === "on",
    reservationNote: str(fd, "reservationNote"),
    imageUrl: str(fd, "imageUrl"),
    isActive: fd.get("isActive") === "on",
    sortOrder: str(fd, "sortOrder") || "0",
    presets,
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const d = parsed.data;

  const priceCents = d.priceMode === "FORFAIT" ? d.price : null;
  if (d.priceMode === "FORFAIT" && priceCents == null) {
    return { ok: false, error: "Indique un prix pour une offre au forfait." };
  }
  const totalPresets = d.presets.reduce((sum, p) => sum + p.count, 0);
  if (d.presets.length > 0 && totalPresets !== d.mealCount) {
    return {
      ok: false,
      error: `La composition totalise ${totalPresets} repas alors que l'offre en compte ${d.mealCount}.`,
    };
  }

  const base = {
    titleFr: d.titleFr,
    subtitleFr: d.subtitleFr || null,
    badge: d.badge || null,
    bullets: linesToArray(d.bulletsText),
    mealCount: d.mealCount,
    priceMode: d.priceMode,
    priceCents,
    includesDelivery: d.includesDelivery,
    reservationNote: d.reservationNote || null,
    imageUrl: d.imageUrl || null,
    isActive: d.isActive,
    sortOrder: d.sortOrder,
  };
  const presetsData = d.presets.map((p, i) => ({
    family: p.family,
    count: p.count,
    sortOrder: i + 1,
  }));

  try {
    if (d.id) {
      await prisma.offer.update({
        where: { id: d.id },
        data: { ...base, presets: { deleteMany: {}, create: presetsData } },
      });
    } else {
      await prisma.offer.create({
        data: { ...base, slug: makeSlug(d.titleFr, "offre"), presets: { create: presetsData } },
      });
    }
    refreshSite();
    refreshAdmin();
    return { ok: true, success: d.id ? "Offre mise à jour." : "Offre ajoutée." };
  } catch (e) {
    logError("offer", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

// ---------------------------------------------------------------------------
// Zones de livraison
// ---------------------------------------------------------------------------

export async function saveZone(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = zoneSchema.safeParse({
    id: str(fd, "id") || undefined,
    name: str(fd, "name"),
    fee: str(fd, "fee"),
    freeFromMeals: str(fd, "freeFromMeals"),
    note: str(fd, "note"),
    isActive: fd.get("isActive") === "on",
    sortOrder: str(fd, "sortOrder") || "0",
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { id, fee, ...rest } = parsed.data;
  const data = {
    name: rest.name,
    feeCents: fee,
    freeFromMeals: rest.freeFromMeals,
    note: rest.note || null,
    isActive: rest.isActive,
    sortOrder: rest.sortOrder,
  };
  try {
    if (id) {
      await prisma.deliveryZone.update({ where: { id }, data });
    } else {
      await prisma.deliveryZone.create({ data });
    }
    refreshSite();
    refreshAdmin();
    return { ok: true, success: id ? "Zone mise à jour." : "Zone ajoutée." };
  } catch (e) {
    logError("zone", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

/** Enregistre uniquement les heures limites de commande (onglet Livraison & horaires). */
export async function saveCutoffs(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z
    .object({
      cutoffMidi: hhmmField,
      cutoffSoir: hhmmField,
    })
    .safeParse({
      cutoffMidi: str(fd, "cutoffMidi"),
      cutoffSoir: str(fd, "cutoffSoir"),
    });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  try {
    await prisma.settings.update({
      where: { id: 1 },
      data: { cutoffMidi: parsed.data.cutoffMidi, cutoffSoir: parsed.data.cutoffSoir },
    });
    refreshSite();
    refreshAdmin();
    return { ok: true, success: "Horaires de commande enregistrés." };
  } catch (e) {
    logError("cutoffs", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

export async function deleteZone(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  try {
    const used = await prisma.order.count({ where: { zoneId: id } });
    if (used > 0) {
      return {
        ok: false,
        error: "Des commandes utilisent cette zone : décoche « Visible » pour la masquer au lieu de la supprimer.",
      };
    }
    await prisma.deliveryZone.delete({ where: { id } });
    refreshSite();
    refreshAdmin();
    return { ok: true, success: "Zone supprimée." };
  } catch (e) {
    logError("zone-delete", e);
    return { ok: false, error: "Suppression impossible." };
  }
}

// ---------------------------------------------------------------------------
// Réglages, textes, FAQ, WhatsApp
// ---------------------------------------------------------------------------

export async function saveSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse({
    basePrice: str(fd, "basePrice"),
    maxSupplements: str(fd, "maxSupplements"),
    cutoffMidi: str(fd, "cutoffMidi"),
    cutoffSoir: str(fd, "cutoffSoir"),
    acceptingOrders: fd.get("acceptingOrders") === "on",
    instagramHandle: str(fd, "instagramHandle").replace(/^@+/, ""),
    whatsappPublic: str(fd, "whatsappPublic"),
    deliveryNote: str(fd, "deliveryNote"),
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const d = parsed.data;
  try {
    await prisma.settings.update({
      where: { id: 1 },
      data: {
        basePriceCents: d.basePrice,
        maxSupplements: d.maxSupplements,
        cutoffMidi: d.cutoffMidi,
        cutoffSoir: d.cutoffSoir,
        acceptingOrders: d.acceptingOrders,
        instagramHandle: d.instagramHandle || null,
        whatsappPublic: d.whatsappPublic || null,
        deliveryNote: d.deliveryNote || null,
      },
    });
    refreshSite();
    refreshAdmin();
    return { ok: true, success: "Réglages enregistrés." };
  } catch (e) {
    logError("settings", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

export async function saveContent(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = contentSchema.safeParse({
    key: str(fd, "key"),
    valueFr: str(fd, "valueFr"),
    imageUrl: str(fd, "imageUrl"),
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { key, valueFr, imageUrl } = parsed.data;
  try {
    const hasImage = fd.has("imageUrl");
    await prisma.contentBlock.upsert({
      where: { key },
      create: { key, valueFr, imageUrl: hasImage ? imageUrl || null : null },
      update: {
        valueFr,
        ...(hasImage ? { imageUrl: imageUrl || null } : {}),
      },
    });
    refreshSite();
    refreshAdmin();
    return { ok: true, success: "Texte enregistré." };
  } catch (e) {
    logError("content", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

export async function saveFaq(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = faqSchema.safeParse({
    id: str(fd, "id") || undefined,
    questionFr: str(fd, "questionFr"),
    answerFr: str(fd, "answerFr"),
    sortOrder: str(fd, "sortOrder") || "0",
    isActive: fd.get("isActive") === "on",
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { id, ...rest } = parsed.data;
  try {
    if (id) {
      await prisma.faqItem.update({
        where: { id },
        data: {
          questionFr: rest.questionFr,
          answerFr: rest.answerFr,
          sortOrder: rest.sortOrder,
          isActive: rest.isActive,
        },
      });
    } else {
      await prisma.faqItem.create({
        data: {
          questionFr: rest.questionFr,
          answerFr: rest.answerFr,
          sortOrder: rest.sortOrder,
          isActive: rest.isActive,
        },
      });
    }
    refreshSite();
    refreshAdmin();
    return { ok: true, success: id ? "Question mise à jour." : "Question ajoutée." };
  } catch (e) {
    logError("faq", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

export async function deleteFaq(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  try {
    await prisma.faqItem.delete({ where: { id } });
    refreshSite();
    refreshAdmin();
    return { ok: true, success: "Question supprimée." };
  } catch (e) {
    logError("faq-delete", e);
    return { ok: false, error: "Suppression impossible." };
  }
}

export async function saveRecipient(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = recipientSchema.safeParse({
    role: str(fd, "role"),
    label: str(fd, "label"),
    phone: str(fd, "phone"),
    templateName: str(fd, "templateName"),
    language: str(fd, "language") || "fr",
    isActive: fd.get("isActive") === "on",
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const d = parsed.data;
  try {
    const data = {
      label: d.label,
      phone: normalizeMoroccanPhone(d.phone) ?? d.phone.trim(),
      templateName: d.templateName,
      language: d.language,
      isActive: d.isActive,
    };
    await prisma.whatsAppRecipient.upsert({
      where: { role: d.role },
      create: { role: d.role, ...data },
      update: data,
    });
    refreshAdmin();
    return { ok: true, success: "Destinataire enregistré." };
  } catch (e) {
    logError("recipient", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}
