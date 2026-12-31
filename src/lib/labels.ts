import type {
  OrderStatus,
  ServiceSlot,
  WhatsAppRole,
  WhatsAppStatus,
} from "@/generated/prisma/client";

export const ORDER_STATUS_ORDER: OrderStatus[] = [
  "NOUVELLE",
  "CONFIRMEE",
  "EN_PREPARATION",
  "PRETE",
  "EN_LIVRAISON",
  "LIVREE",
  "ANNULEE",
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NOUVELLE: "Nouvelle",
  CONFIRMEE: "Confirmée",
  EN_PREPARATION: "En préparation",
  PRETE: "Prête",
  EN_LIVRAISON: "En livraison",
  LIVREE: "Livrée",
  ANNULEE: "Annulée",
};

export const SLOT_LABELS: Record<ServiceSlot, string> = {
  MIDI: "Midi",
  SOIR: "Soir",
};

export const WHATSAPP_ROLE_LABELS: Record<WhatsAppRole, string> = {
  CUISINE: "Cuisine",
  LIVREUR: "Livreur",
  GERANT: "Gérant",
};

export const WHATSAPP_STATUS_LABELS: Record<WhatsAppStatus, string> = {
  EN_ATTENTE: "En attente",
  ENVOYE: "Envoyé",
  ECHEC: "Échec",
  NON_CONFIGURE: "Non configuré",
};

export function formatOrderNumber(n: number): string {
  return String(n).padStart(4, "0");
}
