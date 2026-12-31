/**
 * Horaires de livraison — heure de Casablanca (Africa/Casablanca).
 * Règles (modifiables dans l'admin via Settings) :
 *  - MIDI : commande jusqu'à `cutoffMidi` (21:00) la veille de la livraison.
 *  - SOIR : commande jusqu'à `cutoffSoir` (14:00) le jour même de la livraison.
 */

export type Slot = "MIDI" | "SOIR";

export type Cutoffs = {
  cutoffMidi: string; // "HH:MM"
  cutoffSoir: string; // "HH:MM"
};

export type CasablancaNow = {
  date: string; // YYYY-MM-DD
  minutes: number; // minutes depuis minuit
};

const timeZone = "Africa/Casablanca";

export function casablancaNow(now: Date = new Date()): CasablancaNow {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts: Record<string, string> = {};
  for (const p of f.formatToParts(now)) parts[p.type] = p.value;
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  return { date, minutes };
}

export function parseHm(hm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!m) return 0;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return 0;
  return h * 60 + min;
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Date limite de commande (YYYY-MM-DD) pour une livraison `deliveryDate` sur le créneau `slot`. */
export function orderDeadlineDate(deliveryDate: string, slot: Slot): string {
  return slot === "MIDI" ? addDays(deliveryDate, -1) : deliveryDate;
}

/** Vrai si une commande passée à `now` peut encore être livrée le `deliveryDate` sur `slot`. */
export function isSlotAllowed(
  deliveryDate: string,
  slot: Slot,
  now: Date,
  cutoffs: Cutoffs,
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) return false;
  const { date: today, minutes } = casablancaNow(now);
  const deadline = orderDeadlineDate(deliveryDate, slot);
  const cutoffMinutes = parseHm(slot === "MIDI" ? cutoffs.cutoffMidi : cutoffs.cutoffSoir);
  if (deadline < today) return false;
  if (deadline === today) return minutes < cutoffMinutes;
  return true;
}

/**
 * Prochaines dates de livraison possibles pour un créneau, à partir d'aujourd'hui.
 * Renvoie des dates ISO (YYYY-MM-DD) triées, sur `days` jours à venir.
 */
export function deliveryDateOptions(
  slot: Slot,
  now: Date,
  cutoffs: Cutoffs,
  days = 21,
): string[] {
  const { date: today } = casablancaNow(now);
  const out: string[] = [];
  for (let i = 0; i <= days; i++) {
    const d = addDays(today, i);
    if (isSlotAllowed(d, slot, now, cutoffs)) out.push(d);
  }
  return out;
}

/** Première date possible pour un créneau (null si aucune dans la fenêtre). */
export function earliestDeliveryDate(
  slot: Slot,
  now: Date,
  cutoffs: Cutoffs,
  days = 21,
): string | null {
  return deliveryDateOptions(slot, now, cutoffs, days)[0] ?? null;
}

const frDate = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const frDateShort = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "2026-12-31" -> "jeudi 31 décembre" */
export function formatDateFr(isoDate: string, short = false): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return (short ? frDateShort : frDate).format(d);
}

/** Date du jour à Casablanca au format ISO (YYYY-MM-DD). */
export function todayCasablanca(now: Date = new Date()): string {
  return casablancaNow(now).date;
}

/** "2026-12-31" -> Date UTC à midi (pour stocker une date sans décalage de fuseau). */
export function isoToDate(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00Z`);
}

/** Date Prisma (@db.Date) -> "YYYY-MM-DD" */
export function dateToIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
