import { prisma } from "@/lib/db";
import { dateToIso } from "@/lib/cutoffs";
import { toMoroccanE164Digits } from "@/lib/phone";
import { WHATSAPP_ROLE_LABELS } from "@/lib/labels";
import {
  buildTemplateVariables,
  isWhatsAppEnvConfigured,
  sendWhatsAppTemplate,
  whatsAppEnv,
  type WhatsAppOrderSnapshot,
} from "@/lib/whatsapp";
import type { WhatsAppRole, WhatsAppStatus } from "@/generated/prisma/client";

const ROLES: WhatsAppRole[] = ["CUISINE", "LIVREUR", "GERANT"];

async function loadOrderSnapshot(orderId: string): Promise<WhatsAppOrderSnapshot | null> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { orderBy: { position: "asc" }, include: { supplements: true } } },
  });
  if (!order) return null;
  return {
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    addressLine: order.addressLine,
    zoneName: order.zoneName,
    deliveryDate: dateToIso(order.deliveryDate),
    slot: order.slot,
    note: order.note,
    totalCents: order.totalCents,
    hasOffer: Boolean(order.offerId || order.offerTitle),
    items: order.items.map((i) => ({
      proteinName: i.proteinName,
      carbName: i.carbName,
      noStarch: i.noStarch,
      quantity: i.quantity,
      supplements: i.supplements.map((s) => ({ name: s.name, quantity: s.quantity })),
    })),
  };
}

type AttemptResult = { status: WhatsAppStatus; message: string | null };

async function attemptSend(
  orderId: string,
  role: WhatsAppRole,
  snapshot: WhatsAppOrderSnapshot,
): Promise<AttemptResult> {
  const variables = buildTemplateVariables(role, snapshot);
  const recipient = await prisma.whatsAppRecipient.findUnique({ where: { role } });
  const env = whatsAppEnv();

  let existing = await prisma.whatsAppMessage.findFirst({
    where: { orderId, role },
    orderBy: { createdAt: "desc" },
  });

  const templateName = recipient?.templateName ?? existing?.templateName ?? "";
  const phoneDigits = recipient?.phone ? toMoroccanE164Digits(recipient.phone) : null;
  const recipientPhone = recipient?.phone ?? existing?.recipientPhone ?? "";

  const baseData = {
    orderId,
    role,
    recipientPhone,
    templateName,
    language: recipient?.language ?? existing?.language ?? "fr",
    variables,
  };

  if (!existing) {
    existing = await prisma.whatsAppMessage.create({
      data: { ...baseData, status: "EN_ATTENTE" },
    });
  }

  if (!recipient || !recipient.isActive || !templateName || !phoneDigits) {
    await prisma.whatsAppMessage.update({
      where: { id: existing.id },
      data: {
        ...baseData,
        status: "NON_CONFIGURE",
        errorCode: null,
        errorMessage: `Destinataire ${WHATSAPP_ROLE_LABELS[role]} non configuré (numéro ou modèle manquant)`,
      },
    });
    return { status: "NON_CONFIGURE", message: null };
  }

  if (!isWhatsAppEnvConfigured(env)) {
    await prisma.whatsAppMessage.update({
      where: { id: existing.id },
      data: {
        ...baseData,
        status: "NON_CONFIGURE",
        errorCode: null,
        errorMessage: "Clés API WhatsApp absentes (WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID)",
      },
    });
    return { status: "NON_CONFIGURE", message: null };
  }

  const result = await sendWhatsAppTemplate({
    toDigits: phoneDigits,
    templateName,
    language: baseData.language,
    variables,
    env,
  });

  if (result.ok) {
    await prisma.whatsAppMessage.update({
      where: { id: existing.id },
      data: {
        ...baseData,
        status: "ENVOYE",
        providerMessageId: result.messageId,
        errorCode: null,
        errorMessage: null,
        attempts: { increment: 1 },
        lastAttemptAt: new Date(),
        sentAt: new Date(),
      },
    });
    return { status: "ENVOYE", message: null };
  }

  await prisma.whatsAppMessage.update({
    where: { id: existing.id },
    data: {
      ...baseData,
      status: "ECHEC",
      errorCode: result.errorCode,
      errorMessage: result.errorMessage,
      attempts: { increment: 1 },
      lastAttemptAt: new Date(),
    },
  });
  return { status: "ECHEC", message: result.errorMessage };
}

export type NotifySummary = {
  role: WhatsAppRole;
  status: WhatsAppStatus;
  error: string | null;
};

/**
 * Envoie (ou tente d'envoyer) les 3 messages WhatsApp d'une commande.
 * Ne lance JAMAIS d'exception : la commande est déjà enregistrée.
 */
export async function notifyOrderWhatsApp(orderId: string): Promise<NotifySummary[]> {
  const out: NotifySummary[] = [];
  try {
    const snapshot = await loadOrderSnapshot(orderId);
    if (!snapshot) return out;
    for (const role of ROLES) {
      try {
        const res = await attemptSend(orderId, role, snapshot);
        out.push({ role, status: res.status, error: res.message });
      } catch (e) {
        console.error(`[WhatsApp] ${role} — erreur inattendue`, e);
        out.push({ role, status: "ECHEC", error: e instanceof Error ? e.message : "Erreur inconnue" });
      }
    }
  } catch (e) {
    console.error("[WhatsApp] notification impossible", e);
  }
  return out;
}

/** Relance un message précis (même après échec). */
export async function retryWhatsAppMessage(messageId: string): Promise<AttemptResult> {
  const msg = await prisma.whatsAppMessage.findUnique({ where: { id: messageId } });
  if (!msg) return { status: "ECHEC", message: "Message introuvable" };
  try {
    const snapshot = await loadOrderSnapshot(msg.orderId);
    if (!snapshot) return { status: "ECHEC", message: "Commande introuvable" };
    return await attemptSend(msg.orderId, msg.role, snapshot);
  } catch (e) {
    return { status: "ECHEC", message: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}
