"use server";

import { createOrder, OrderError } from "@/server/orders";
import type { CheckoutInput } from "@/lib/validation";

export type SubmitOrderResult =
  | { ok: true; token: string }
  | { ok: false; error: string; field?: string };

/**
 * Action serveur appelée par le formulaire de commande du site.
 * Tous les prix sont recalculés côté serveur à partir de la base.
 */
export async function submitOrder(input: CheckoutInput): Promise<SubmitOrderResult> {
  try {
    const res = await createOrder(input, { channel: "SITE" });
    return { ok: true, token: res.publicToken };
  } catch (e) {
    if (e instanceof OrderError) {
      return { ok: false, error: e.message, field: e.field };
    }
    console.error("[commande] erreur inattendue", e);
    return {
      ok: false,
      error: "Une erreur est survenue lors de l'enregistrement. Réessaie ou écris-nous sur WhatsApp.",
    };
  }
}
