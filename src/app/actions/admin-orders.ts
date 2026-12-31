"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/server/auth";
import { cancelOrderSchema, statusUpdateSchema, type CheckoutInput } from "@/lib/validation";
import { createOrder, OrderError } from "@/server/orders";
import { retryWhatsAppMessage } from "@/server/whatsapp";
import { ORDER_STATUS_LABELS } from "@/lib/labels";
import { str } from "@/server/admin";
import type { ActionState } from "@/lib/admin-forms";

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

/** Change le statut d'une commande et journalise le changement. */
export async function updateOrderStatus(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const parsed = statusUpdateSchema.safeParse({
    orderId: str(fd, "orderId"),
    status: str(fd, "status"),
    note: str(fd, "note"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Champs invalides." };
  }
  const { orderId, status, note } = parsed.data;
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true },
    });
    if (!order) return { ok: false, error: "Commande introuvable." };
    if (order.status === status) {
      return { ok: false, error: `La commande est déjà au statut « ${ORDER_STATUS_LABELS[status]} ».` };
    }
    await prisma.$transaction([
      prisma.order.update({ where: { id: orderId }, data: { status } }),
      prisma.orderStatusHistory.create({
        data: {
          orderId,
          status,
          note: note || null,
          changedById: user.id,
          changedByName: user.name,
        },
      }),
    ]);
    refresh();
    return { ok: true, success: `Statut passé à « ${ORDER_STATUS_LABELS[status]} ».` };
  } catch (e) {
    console.error("[admin:statut]", e);
    return { ok: false, error: "Mise à jour impossible." };
  }
}

/** Annule une commande (statut ANNULEE) avec un motif facultatif. */
export async function cancelOrderAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const parsed = cancelOrderSchema.safeParse({
    orderId: str(fd, "orderId"),
    reason: str(fd, "reason"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Champs invalides." };
  }
  const { orderId, reason } = parsed.data;
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true },
    });
    if (!order) return { ok: false, error: "Commande introuvable." };
    if (order.status === "ANNULEE") {
      return { ok: false, error: "Cette commande est déjà annulée." };
    }
    await prisma.$transaction([
      prisma.order.update({ where: { id: orderId }, data: { status: "ANNULEE" } }),
      prisma.orderStatusHistory.create({
        data: {
          orderId,
          status: "ANNULEE",
          note: reason || "Commande annulée depuis l'admin",
          changedById: user.id,
          changedByName: user.name,
        },
      }),
    ]);
    refresh();
    return { ok: true, success: "Commande annulée. Les commandes passées ne sont jamais supprimées." };
  } catch (e) {
    console.error("[admin:annulation]", e);
    return { ok: false, error: "Annulation impossible." };
  }
}

/** Relance l'envoi WhatsApp d'un message en échec ou non configuré. */
export async function retryWhatsAppAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const messageId = str(fd, "messageId");
  try {
    const msg = await prisma.whatsAppMessage.findUnique({ where: { id: messageId } });
    if (!msg) return { ok: false, error: "Message introuvable." };
    const res = await retryWhatsAppMessage(messageId);
    refresh();
    if (res.status === "ENVOYE") return { ok: true, success: "Message WhatsApp envoyé." };
    if (res.status === "NON_CONFIGURE") {
      return {
        ok: false,
        error:
          "Clés API WhatsApp absentes : ajoute WHATSAPP_ACCESS_TOKEN et WHATSAPP_PHONE_NUMBER_ID dans le fichier .env du serveur, puis redémarre l'application.",
      };
    }
    return { ok: false, error: `Échec de l'envoi : ${res.message ?? "erreur inconnue"}` };
  } catch (e) {
    console.error("[admin:whatsapp-retry]", e);
    return { ok: false, error: "Relance impossible." };
  }
}

export type ManualOrderResult =
  | { ok: true; id: string }
  | { ok: false; error: string; field?: string };

/** Commande manuelle saisie par le gérant (téléphone, comptoir…). */
export async function createManualOrderAction(input: CheckoutInput): Promise<ManualOrderResult> {
  const user = await requireAdmin();
  try {
    const res = await createOrder(input, { channel: "MANUEL", userId: user.id });
    refresh();
    return { ok: true, id: res.id };
  } catch (e) {
    if (e instanceof OrderError) return { ok: false, error: e.message, field: e.field };
    console.error("[admin:commande-manuelle]", e);
    return { ok: false, error: "Erreur lors de l'enregistrement de la commande." };
  }
}
