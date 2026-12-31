"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";

/** Bouton « Choisir cette offre » : pré-remplit le panier avec les repas de l'offre. */
export function OfferApplyButton({
  offerId,
  offerTitle,
}: {
  offerId: string;
  offerTitle: string;
}) {
  const { applyOffer, offerId: currentOfferId, totals } = useCart();
  const [error, setError] = useState<string | null>(null);
  const active = currentOfferId === offerId && totals.offerApplied;

  return (
    <div>
      <button
        type="button"
        disabled={active}
        onClick={() => {
          const res = applyOffer(offerId);
          setError(res.ok ? null : (res.message ?? "Offre indisponible pour le moment."));
        }}
        className={active ? "btn-dark w-full" : "btn-primary w-full"}
        aria-label={
          active ? `Offre ${offerTitle} appliquée` : `Choisir l'offre ${offerTitle} et ouvrir le panier`
        }
      >
        {active ? (
          <>
            <Check className="h-4 w-4" /> Offre appliquée
          </>
        ) : (
          <>
            Choisir cette offre <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
