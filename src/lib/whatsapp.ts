/**
 * WhatsApp Business Cloud API — constructions pures (testables) + appel HTTP.
 * Les variables de modèle ne contiennent JAMAIS de retour à la ligne.
 */
import type { ServiceSlot, WhatsAppRole } from "@/generated/prisma/client";
import { formatDh } from "./money";
import { formatDateFr } from "./cutoffs";
import { SLOT_LABELS } from "./labels";

/** Supprime retours à la ligne, tabulations et espaces multiples. */
export function sanitizeVariable(input: string): string {
  return input.replace(/\s+/g, " ").trim().slice(0, 900);
}

export type WhatsAppOrderItem = {
  proteinName: string;
  carbName: string;
  noStarch: boolean;
  quantity: number;
  supplements: { name: string; quantity: number }[];
};

export type WhatsAppOrderSnapshot = {
  orderNumber: number;
  customerName: string;
  customerPhone: string;
  addressLine: string;
  zoneName: string;
  deliveryDate: string; // YYYY-MM-DD
  slot: ServiceSlot;
  note: string | null;
  totalCents: number;
  /** Vrai si la commande contient une offre : le paiement se fait alors à l'avance. */
  hasOffer: boolean;
  items: WhatsAppOrderItem[];
};

export function mealCountOf(order: Pick<WhatsAppOrderSnapshot, "items">): number {
  return order.items.reduce((sum, i) => sum + i.quantity, 0);
}

/** "2 × Poulet herbes & citron + Riz aux herbes | 1 × Bœuf haché + Sans féculent (+ 1 Supplément riz)" */
export function compositionText(order: Pick<WhatsAppOrderSnapshot, "items">): string {
  return order.items
    .map((item) => {
      const qty = item.quantity > 1 ? `${item.quantity} × ` : "";
      let text = `${qty}${item.proteinName} + ${item.carbName}`;
      if (item.noStarch) text += " (sans féculent, plus de légumes)";
      if (item.supplements.length) {
        text += ` (+ ${item.supplements.map((s) => `${s.quantity} × ${s.name}`).join(", ")})`;
      }
      return text;
    })
    .join(" | ");
}

/**
 * Variables du modèle pour chaque destinataire (dans l'ordre des {{1}}, {{2}}, …).
 *  - CUISINE : numéro, date, créneau, composition, quantités, notes
 *  - LIVREUR : nom, téléphone, adresse, zone, créneau, montant (à encaisser ou payé à l'avance)
 *  - GERANT  : numéro, date et créneau, client, adresse et zone, composition, total, note
 */
export function buildTemplateVariables(role: WhatsAppRole, order: WhatsAppOrderSnapshot): string[] {
  const dateLabel = formatDateFr(order.deliveryDate);
  const slotLabel = SLOT_LABELS[order.slot];
  const composition = compositionText(order);
  const meals = `${mealCountOf(order)} repas`;
  const note = order.note && order.note.trim() ? order.note.trim() : "Aucune";

  let vars: string[];
  if (role === "CUISINE") {
    vars = [String(order.orderNumber), dateLabel, slotLabel, composition, meals, note];
  } else if (role === "LIVREUR") {
    vars = [
      order.customerName,
      order.customerPhone,
      order.addressLine,
      order.zoneName,
      `${dateLabel} ${slotLabel}`,
      order.hasOffer
        ? `${formatDh(order.totalCents)} — payé à l'avance`
        : `${formatDh(order.totalCents)} à encaisser`,
    ];
  } else {
    vars = [
      String(order.orderNumber),
      `${dateLabel} ${slotLabel}`,
      `${order.customerName} — ${order.customerPhone}`,
      `${order.addressLine} — ${order.zoneName}`,
      composition,
      `${formatDh(order.totalCents)} — ${order.hasOffer ? "paiement à l'avance" : "paiement à la livraison"}`,
      note,
    ];
  }
  return vars.map(sanitizeVariable);
}

/** Documentation des modèles (affichée dans l'admin / README). */
export const WHATSAPP_TEMPLATE_DOCS: Record<
  WhatsAppRole,
  { label: string; variables: string[]; sample: string }
> = {
  CUISINE: {
    label: "Cuisine",
    variables: [
      "Numéro de commande",
      "Date de livraison",
      "Créneau (Midi / Soir)",
      "Composition des repas",
      "Quantité totale",
      "Notes du client",
    ],
    sample:
      "Nouvelle commande {{1}} pour {{2}} ({{3}}). Composition : {{4}}. Quantité : {{5}}. Notes : {{6}}.",
  },
  LIVREUR: {
    label: "Livreur",
    variables: [
      "Nom du client",
      "Téléphone",
      "Adresse",
      "Zone",
      "Date et créneau",
      "Montant (à encaisser ou payé à l'avance)",
    ],
    sample:
      "Livraison NQI : {{1}} ({{2}}), {{3}}, zone {{4}}. Créneau : {{5}}. Montant : {{6}}.",
  },
  GERANT: {
    label: "Gérant",
    variables: [
      "Numéro de commande",
      "Date et créneau",
      "Client (nom — téléphone)",
      "Adresse et zone",
      "Composition",
      "Total et paiement",
      "Note",
    ],
    sample:
      "Commande {{1}} — {{2}}. Client : {{3}}. Livraison : {{4}}. Composition : {{5}}. Total : {{6}}. Note : {{7}}.",
  },
};

export type WhatsAppSendResult =
  | { ok: true; messageId: string | null }
  | { ok: false; errorCode: string | null; errorMessage: string };

export type WhatsAppEnv = {
  token?: string;
  phoneNumberId?: string;
  apiVersion?: string;
};

export function whatsAppEnv(): WhatsAppEnv {
  return {
    token: process.env.WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    apiVersion: process.env.WHATSAPP_API_VERSION || "v23.0",
  };
}

export function isWhatsAppEnvConfigured(env: WhatsAppEnv = whatsAppEnv()): boolean {
  return Boolean(env.token && env.phoneNumberId);
}

/** Envoie un modèle approuvé via WhatsApp Cloud API. Ne lance jamais d'exception. */
export async function sendWhatsAppTemplate(opts: {
  toDigits: string;
  templateName: string;
  language: string;
  variables: string[];
  env?: WhatsAppEnv;
  fetchImpl?: typeof fetch;
}): Promise<WhatsAppSendResult> {
  const env = opts.env ?? whatsAppEnv();
  const fetchFn = opts.fetchImpl ?? fetch;
  if (!env.token || !env.phoneNumberId) {
    return { ok: false, errorCode: "NON_CONFIGURE", errorMessage: "Clés API WhatsApp absentes" };
  }
  const url = `https://graph.facebook.com/${env.apiVersion}/${env.phoneNumberId}/messages`;
  const body = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: opts.toDigits,
    type: "template",
    template: {
      name: opts.templateName,
      language: { code: opts.language },
      components: [
        {
          type: "body",
          parameters: opts.variables.map((v) => ({ type: "text", text: sanitizeVariable(v) })),
        },
      ],
    },
  };
  try {
    const res = await fetchFn(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    let json: unknown = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    if (!res.ok) {
      const err = (json as { error?: { message?: string; code?: number | string } } | null)?.error;
      return {
        ok: false,
        errorCode: err?.code != null ? String(err.code) : String(res.status),
        errorMessage: err?.message ?? `Erreur HTTP ${res.status}`,
      };
    }
    const messageId =
      (json as { messages?: { id?: string }[] } | null)?.messages?.[0]?.id ?? null;
    return { ok: true, messageId };
  } catch (e) {
    return {
      ok: false,
      errorCode: "RESEAU",
      errorMessage: e instanceof Error ? e.message : "Erreur réseau inconnue",
    };
  }
}
