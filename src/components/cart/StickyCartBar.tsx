"use client";

import { ArrowRight, ShoppingBag } from "lucide-react";
import { useCart } from "./CartProvider";
import { formatDh } from "@/lib/money";

/** Barre panier fixe en bas d'écran, sur mobile uniquement. */
export function StickyCartBar() {
  const { hydrated, totals, drawerOpen, openDrawer } = useCart();
  if (!hydrated || drawerOpen || totals.mealCount === 0) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 px-3 md:hidden"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <button
        type="button"
        onClick={openDrawer}
        className="flex w-full items-center justify-between gap-3 rounded-2xl bg-forest px-3.5 py-3 text-left text-cream shadow-float"
        aria-label="Ouvrir le panier"
      >
        <span className="flex items-center gap-2.5">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-orange text-forest">
            <ShoppingBag className="h-4 w-4" />
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-cream px-1 text-[0.7rem] font-extrabold text-forest">
              {totals.mealCount}
            </span>
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-extrabold">
              {totals.mealCount} repas · {formatDh(totals.totalCents ?? totals.subtotalCents)}
            </span>
            <span className="block text-[0.7rem] text-cream/70">
              {totals.totalCents != null ? "Total avec livraison" : "Hors livraison"}
            </span>
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-orange px-3 py-1.5 text-xs font-extrabold text-forest">
          Voir <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </button>
    </div>
  );
}
