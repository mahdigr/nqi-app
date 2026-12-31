/** Montants : tout est stocké en centimes entiers (40 DH = 4000). */

export function formatDh(cents: number): string {
  const dh = cents / 100;
  const text = Number.isInteger(dh)
    ? String(dh)
    : dh
        .toFixed(2)
        .replace(".", ",")
        .replace(/,?0+$/, "");
  return `${text} DH`;
}

/** "40" / "40,5" / "40.50" -> 4000 / 4050 / 4050. Renvoie null si invalide ou négatif. */
export function parseDhToCents(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const [whole, frac = ""] = raw.split(".");
  const cents = Number(whole) * 100 + Number((frac + "00").slice(0, 2));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** 4000 -> "40" (pour les champs de formulaire en dirhams). */
export function centsToDhInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "";
  return String(cents / 100).replace(".", ",");
}
