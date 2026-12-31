"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  buildPackLines,
  computeTotals,
  type CartLineInput,
  type Catalog,
  type Totals,
} from "@/lib/pricing";

const STORAGE_KEY = "nqi-cart-v1";

type StoredCart = {
  lines: CartLineInput[];
  offerId: string | null;
  zoneId: string | null;
};

export type NewLine = Omit<CartLineInput, "key">;

type CartContextValue = {
  hydrated: boolean;
  catalog: Catalog;
  lines: CartLineInput[];
  offerId: string | null;
  zoneId: string | null;
  totals: Totals;
  drawerOpen: boolean;
  editingKey: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  addLine: (line: NewLine) => void;
  updateLine: (key: string, line: NewLine) => void;
  removeLine: (key: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  setZoneId: (zoneId: string | null) => void;
  applyOffer: (offerId: string) => { ok: boolean; message?: string };
  removeOffer: () => void;
  setEditingKey: (key: string | null) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function makeKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `l-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const isInt = (n: unknown, min: number, max: number): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= min && n <= max;

function sanitizeLine(raw: unknown): CartLineInput | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.key !== "string" || typeof r.proteinId !== "string" || typeof r.carbId !== "string") {
    return null;
  }
  if (!isInt(r.quantity, 1, 99)) return null;
  const supplements: CartLineInput["supplements"] = [];
  if (Array.isArray(r.supplements)) {
    for (const s of r.supplements) {
      if (!s || typeof s !== "object") continue;
      const sr = s as Record<string, unknown>;
      if (typeof sr.supplementId === "string" && isInt(sr.quantity, 1, 20)) {
        supplements.push({ supplementId: sr.supplementId, quantity: sr.quantity });
      }
    }
  }
  return {
    key: r.key,
    proteinId: r.proteinId,
    carbId: r.carbId,
    supplements,
    quantity: r.quantity,
  };
}

function loadStored(catalog: Catalog): StoredCart {
  if (typeof window === "undefined") return { lines: [], offerId: null, zoneId: null };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { lines: [], offerId: null, zoneId: null };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const lines = Array.isArray(parsed.lines)
      ? parsed.lines.map(sanitizeLine).filter((l): l is CartLineInput => l !== null).slice(0, 60)
      : [];
    const offerId =
      typeof parsed.offerId === "string" && catalog.offers.some((o) => o.id === parsed.offerId)
        ? parsed.offerId
        : null;
    const zoneId =
      typeof parsed.zoneId === "string" && catalog.zones.some((z) => z.id === parsed.zoneId)
        ? parsed.zoneId
        : null;
    return { lines, offerId, zoneId };
  } catch {
    return { lines: [], offerId: null, zoneId: null };
  }
}

export function CartProvider({ catalog, children }: { catalog: Catalog; children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [lines, setLines] = useState<CartLineInput[]>([]);
  const [offerId, setOfferId] = useState<string | null>(null);
  const [zoneId, setZoneIdState] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);

  // Chargement du panier depuis le navigateur (après le montage pour éviter tout écart d'hydratation).
  useEffect(() => {
    const stored = loadStored(catalog);
    setLines(stored.lines);
    setOfferId(stored.offerId);
    setZoneIdState(stored.zoneId);
    setHydrated(true);
  }, [catalog]);

  // Sauvegarde automatique.
  useEffect(() => {
    if (!hydrated) return;
    try {
      const data: StoredCart = { lines, offerId, zoneId };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* stockage indisponible (navigation privée) : le panier reste en mémoire */
    }
  }, [hydrated, lines, offerId, zoneId]);

  const totals = useMemo(
    () => computeTotals(catalog, lines, { offerId, zoneId }),
    [catalog, lines, offerId, zoneId],
  );

  const addLine = useCallback((line: NewLine) => {
    setLines((prev) => [...prev, { ...line, key: makeKey() }].slice(0, 60));
    // Ajouter un plat à la carte en dehors d'une offre forfaitaire retire l'offre.
    setOfferId(null);
  }, []);

  const updateLine = useCallback((key: string, line: NewLine) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...line, key } : l)));
  }, []);

  const removeLine = useCallback((key: string) => {
    setLines((prev) => prev.filter((l) => l.key !== key));
    setEditingKey((prev) => (prev === key ? null : prev));
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    const q = Math.max(1, Math.min(99, Math.round(quantity)));
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, quantity: q } : l)));
  }, []);

  const clearCart = useCallback(() => {
    setLines([]);
    setOfferId(null);
    setEditingKey(null);
  }, []);

  const setZoneId = useCallback((id: string | null) => setZoneIdState(id), []);

  const removeOffer = useCallback(() => setOfferId(null), []);

  const applyOffer = useCallback(
    (id: string) => {
      const offer = catalog.offers.find((o) => o.id === id);
      if (!offer) return { ok: false, message: "Cette offre n'est plus disponible." };
      const pack = buildPackLines(catalog, offer, makeKey);
      if (!pack) {
        return {
          ok: false,
          message:
            "Cette offre n'est pas disponible pour le moment (un ingrédient de sa composition manque).",
        };
      }
      setLines(pack);
      setOfferId(offer.id);
      setEditingKey(null);
      setDrawerOpen(true);
      return { ok: true };
    },
    [catalog],
  );

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const value: CartContextValue = {
    hydrated,
    catalog,
    lines,
    offerId,
    zoneId,
    totals,
    drawerOpen,
    editingKey,
    openDrawer,
    closeDrawer,
    addLine,
    updateLine,
    removeLine,
    setQuantity,
    clearCart,
    setZoneId,
    applyOffer,
    removeOffer,
    setEditingKey,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé dans <CartProvider>");
  return ctx;
}
