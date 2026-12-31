"use client";

import { ShoppingBag } from "lucide-react";
import { useCart } from "./CartProvider";
import { formatDh } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Bouton d'ouverture du panier avec compteur (utilisé sur /commander). */
export function OpenCartButton({ className }: { className?: string }) {
  const { hydrated, totals, openDrawer } = useCart();
  return (
    <button type="button" onClick={openDrawer} className={cn("btn-dark", className)}>
      <ShoppingBag className="h-4 w-4" />
      {hydrated && totals.mealCount > 0
        ? `Voir mon panier · ${totals.mealCount} repas · ${formatDh(totals.totalCents ?? totals.subtotalCents)}`
        : "Voir mon panier"}
    </button>
  );
}
