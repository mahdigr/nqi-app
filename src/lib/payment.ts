/**
 * Règle de paiement NQI :
 *   - commande avec une offre  -> paiement à l'avance ;
 *   - commande à l'unité       -> paiement à la livraison (espèces).
 * Aucun paiement en ligne, aucun abonnement.
 */
export type PaymentMode = "LIVRAISON" | "AVANCE";

export function paymentModeFor(hasOffer: boolean): PaymentMode {
  return hasOffer ? "AVANCE" : "LIVRAISON";
}

export const PAYMENT_LABELS: Record<PaymentMode, string> = {
  LIVRAISON: "Paiement à la livraison",
  AVANCE: "Paiement à l'avance",
};
