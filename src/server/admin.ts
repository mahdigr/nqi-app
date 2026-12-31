import { randomBytes } from "node:crypto";

/** Lit un champ texte de FormData (chaîne vide si absent). */
export function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

/** Génère un slug unique à partir d'un nom : "Poulet curry" -> "poulet-curry-a1b2c3". */
export function makeSlug(name: string, prefix: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = randomBytes(3).toString("hex");
  return `${prefix}-${base || "element"}-${suffix}`;
}

/**
 * Analyse la composition d'une offre : une famille par ligne, ex. « Poulet: 2 ».
 * Renvoie null si une ligne est invalide.
 */
export function parsePresetsText(text: string): { family: string; count: number }[] | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: { family: string; count: number }[] = [];
  for (const line of lines) {
    const m = /^(.+?)\s*[:=x×]?\s*(\d{1,2})$/i.exec(line);
    if (!m) return null;
    const family = m[1].trim();
    const count = Number(m[2]);
    if (!family || !Number.isInteger(count) || count < 1 || count > 60) return null;
    out.push({ family, count });
  }
  return out;
}

/** Formate la composition d'une offre pour le champ texte de l'admin. */
export function presetsToText(presets: { family: string; count: number }[]): string {
  return presets.map((p) => `${p.family}: ${p.count}`).join("\n");
}
