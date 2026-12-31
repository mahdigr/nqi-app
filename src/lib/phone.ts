/** Numéros marocains : normalisation +212 et affichage lisible. */

/** Retourne l'indicatif international sans "+" (ex. 212722455354) ou null. */
export function toMoroccanE164Digits(input: string): string | null {
  let local = input.replace(/\D/g, "");
  if (local.startsWith("00212")) local = "0" + local.slice(5);
  else if (local.startsWith("212")) local = "0" + local.slice(3);
  if (!/^0[5-7]\d{8}$/.test(local)) return null;
  return "212" + local.slice(1);
}

/** Retourne "+212 6 12 34 56 78" ou null. */
export function normalizeMoroccanPhone(input: string): string | null {
  const digits = toMoroccanE164Digits(input);
  if (!digits) return null;
  const n = digits.slice(3); // 9 chiffres après l'indicatif
  return `+212 ${n.slice(0, 1)} ${n.slice(1, 3)} ${n.slice(3, 5)} ${n.slice(5, 7)} ${n.slice(7, 9)}`;
}

/** Format lisible pour un numéro local ou international ; renvoie l'entrée si non reconnu. */
export function displayPhone(input: string): string {
  return normalizeMoroccanPhone(input) ?? input;
}
