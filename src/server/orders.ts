import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { getSiteData } from "@/server/catalog";
import { computeTotals } from "@/lib/pricing";
import { isSlotAllowed, isoToDate } from "@/lib/cutoffs";
import { normalizeMoroccanPhone } from "@/lib/phone";
import { checkoutSchema, type CheckoutInput } from "@/lib/validation";
import { notifyOrderWhatsApp } from "@/server/whatsapp";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";

export class OrderError extends Error {
  field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.name = "OrderError";
    this.field = field;
  }
}

export type CreateOrderResult = {
  id: string;
  orderNumber: number;
  publicToken: string;
};

/**
 * Enregistre une commande :
 *  1. valide les champs (Zod) ;
 *  2. recharge la carte depuis la base et recalcule TOUS les prix côté serveur ;
 *  3. vérifie le créneau (heure de Casablanca) et la zone ;
 *  4. fige noms, prix et légumes dans Order / OrderItem / OrderItemSupplement ;
 *  5. tente les 3 envois WhatsApp (jamais bloquants).
 */
export async function createOrder(
  input: CheckoutInput,
  opts: { channel: "SITE" | "MANUEL"; userId?: string | null; now?: Date } = { channel: "SITE" },
): Promise<CreateOrderResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new OrderError(first?.message ?? "Commande invalide", String(first?.path[0] ?? ""));
  }
  const data = parsed.data;
  const now = opts.now ?? new Date();
  const site = await getSiteData();
  const { settings, catalog } = site;

  if (!settings.acceptingOrders && opts.channel === "SITE") {
    throw new OrderError("Les commandes sont momentanément fermées. Réessaie plus tard.");
  }

  const zone = catalog.zones.find((z) => z.id === data.zoneId);
  if (!zone) {
    throw new OrderError("La zone de livraison choisie n'est plus disponible.", "zoneId");
  }

  const cutoffs = { cutoffMidi: settings.cutoffMidi, cutoffSoir: settings.cutoffSoir };
  // Les délais de commande s'appliquent au site public ; le gérant peut saisir une commande manuelle hors délai.
  if (opts.channel === "SITE" && !isSlotAllowed(data.deliveryDate, data.slot, now, cutoffs)) {
    const slotLabel = data.slot === "MIDI" ? "Midi" : "Soir";
    throw new OrderError(
      `La date choisie n'est plus disponible pour le créneau ${slotLabel}. Choisis une autre date ou un autre créneau.`,
      "deliveryDate",
    );
  }

  // Recalcul serveur à partir de la carte en base — le client n'impose aucun prix.
  const totals = computeTotals(catalog, data.lines, {
    offerId: data.offerId ?? null,
    zoneId: data.zoneId,
  });
  if (totals.hasErrors) {
    throw new OrderError(totals.errorMessages[0] ?? "Le panier contient une erreur.");
  }
  if (totals.offerMessage) throw new OrderError(totals.offerMessage, "offerId");
  if (totals.deliveryFeeCents === null || totals.totalCents === null) {
    throw new OrderError("Impossible de calculer le total de la commande.");
  }
  if (opts.channel === "SITE" && totals.totalCents <= 0) {
    throw new OrderError("Montant de commande invalide.");
  }

  const totalCents: number = totals.totalCents;
  const deliveryFeeCents: number = totals.deliveryFeeCents;
  const offer = totals.offerApplied ? totals.offer : null;
  const customerPhone = normalizeMoroccanPhone(data.customerPhone) ?? data.customerPhone;
  const publicToken = randomBytes(18).toString("base64url");
  const vegetableNames = site.vegetables.map((v) => v.nameFr);

  const pricingSnapshot = {
    computedAt: now.toISOString(),
    basePriceCents: settings.basePriceCents,
    maxSupplements: settings.maxSupplements,
    zone: { id: zone.id, name: zone.name, feeCents: zone.feeCents },
    offer: offer
      ? {
          id: offer.id,
          title: offer.titleFr,
          mealCount: offer.mealCount,
          priceMode: offer.priceMode,
          priceCents: offer.priceCents,
          includesDelivery: offer.includesDelivery,
        }
      : null,
    lines: totals.lines.map((p) => ({
      protein: p.protein
        ? { id: p.protein.id, name: p.protein.nameFr, deltaCents: p.proteinDeltaCents }
        : null,
      carb: p.carb
        ? {
            id: p.carb.id,
            name: p.carb.nameFr,
            deltaCents: p.carbDeltaCents,
            isNoStarch: p.carb.isNoStarch,
          }
        : null,
      supplements: p.supplements,
      basePriceCents: p.basePriceCents,
      supplementsCents: p.supplementsCents,
      unitPriceCents: p.unitPriceCents,
      quantity: p.line.quantity,
      lineTotalCents: p.lineTotalCents,
    })),
    regularCents: totals.regularCents,
    subtotalCents: totals.subtotalCents,
    discountCents: totals.discountCents,
    deliveryFeeCents: totals.deliveryFeeCents,
    totalCents: totals.totalCents,
    deliveryIsFree: totals.deliveryIsFree,
  };

  const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const order = await tx.order.create({
      data: {
        publicToken,
        channel: opts.channel,
        status: "NOUVELLE",
        customerName: data.customerName,
        customerPhone,
        addressLine: data.addressLine,
        zoneId: zone.id,
        zoneName: zone.name,
        deliveryDate: isoToDate(data.deliveryDate),
        slot: data.slot,
        note: data.note ? data.note : null,
        basePriceCents: settings.basePriceCents,
        subtotalCents: totals.subtotalCents,
        discountCents: totals.discountCents,
        deliveryFeeCents,
        totalCents,
        currency: settings.currency,
        offerId: offer?.id ?? null,
        offerTitle: offer?.titleFr ?? null,
        offerPriceCents: offer ? totals.offerPackCents : null,
        pricingSnapshot,
      },
    });

    for (let i = 0; i < totals.lines.length; i++) {
      const p = totals.lines[i];
      await tx.orderItem.create({
        data: {
          orderId: order.id,
          position: i + 1,
          quantity: p.line.quantity,
          basePriceCents: p.basePriceCents,
          proteinId: p.protein?.id ?? null,
          proteinName: p.protein?.nameFr ?? "",
          proteinFamily: p.protein?.family ?? null,
          proteinDeltaCents: p.proteinDeltaCents,
          carbId: p.carb?.id ?? null,
          carbName: p.carb?.nameFr ?? "",
          carbDeltaCents: p.carbDeltaCents,
          noStarch: p.noStarch,
          supplementsCents: p.supplementsCents,
          unitPriceCents: p.unitPriceCents,
          lineTotalCents: p.lineTotalCents,
          vegetables: vegetableNames,
          supplements: {
            create: p.supplements.map((s) => ({
              supplementId: s.supplementId,
              name: s.name,
              unitPriceCents: s.unitPriceCents,
              quantity: s.quantity,
              lineTotalCents: s.lineTotalCents,
            })),
          },
        },
      });
    }

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: "NOUVELLE",
        note:
          opts.channel === "MANUEL"
            ? "Commande créée manuellement depuis l'admin"
            : "Commande passée sur le site",
        changedById: opts.userId ?? null,
      },
    });

    return order;
  });

  // WhatsApp : après l'enregistrement, jamais bloquant (erreurs capturées dans le journal).
  await notifyOrderWhatsApp(created.id);

  return { id: created.id, orderNumber: created.orderNumber, publicToken: created.publicToken };
}

// ---------------------------------------------------------------------------
// Lectures
// ---------------------------------------------------------------------------

export async function getOrderByToken(publicToken: string) {
  return prisma.order.findUnique({
    where: { publicToken },
    include: {
      items: { orderBy: { position: "asc" }, include: { supplements: true } },
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });
}

export async function getAdminOrder(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      items: { orderBy: { position: "asc" }, include: { supplements: true } },
      statusHistory: { orderBy: { createdAt: "asc" }, include: { changedBy: true } },
      whatsappMessages: { orderBy: { createdAt: "asc" } },
    },
  });
}

export async function listAdminOrders(filter?: { status?: OrderStatus | null; date?: string | null }) {
  return prisma.order.findMany({
    where: {
      ...(filter?.status ? { status: filter.status } : {}),
      ...(filter?.date ? { deliveryDate: isoToDate(filter.date) } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    take: 200,
    include: { items: { orderBy: { position: "asc" } }, whatsappMessages: true },
  });
}
