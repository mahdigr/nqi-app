import { describe, expect, it } from "vitest";
import {
  addDays,
  casablancaNow,
  deliveryDateOptions,
  earliestDeliveryDate,
  formatDateFr,
  isSlotAllowed,
  orderDeadlineDate,
  parseHm,
} from "../src/lib/cutoffs";

const cutoffs = { cutoffMidi: "21:00", cutoffSoir: "14:00" };

/** Instant UTC correspondant à une heure murale donnée à Casablanca (indépendant du décalage UTC). */
function atCasablanca(date: string, time: string): Date {
  const want = parseHm(time);
  let guess = new Date(`${date}T${time}:00Z`);
  for (let i = 0; i < 5; i++) {
    const p = casablancaNow(guess);
    const dayDiff = Math.round(
      (Date.parse(`${p.date}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / 86_400_000,
    );
    const delta = dayDiff * 1440 + (p.minutes - want);
    if (delta === 0) return guess;
    guess = new Date(guess.getTime() - delta * 60_000);
  }
  return guess;
}

describe("parseHm / addDays", () => {
  it("convertit HH:MM en minutes", () => {
    expect(parseHm("21:00")).toBe(1260);
    expect(parseHm("14:30")).toBe(870);
    expect(parseHm("00:05")).toBe(5);
  });
  it("ajoute des jours en traversant les mois", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-12-30", -1)).toBe("2026-12-29");
  });
});

describe("règle MIDI (avant 21h la veille)", () => {
  it("pour une livraison le 31/12, la date limite est le 30/12", () => {
    expect(orderDeadlineDate("2026-12-31", "MIDI")).toBe("2026-12-30");
  });

  it("le 30/12 à 20h59 (Casablanca), la livraison MIDI du 31/12 est encore possible", () => {
    expect(isSlotAllowed("2026-12-31", "MIDI", atCasablanca("2026-12-30", "20:59"), cutoffs)).toBe(true);
  });

  it("le 30/12 à 21h00 pile, c'est trop tard pour le 31/12 MIDI", () => {
    expect(isSlotAllowed("2026-12-31", "MIDI", atCasablanca("2026-12-30", "21:00"), cutoffs)).toBe(false);
  });

  it("le 30/12, la livraison MIDI le jour même (30/12) est impossible", () => {
    expect(isSlotAllowed("2026-12-30", "MIDI", atCasablanca("2026-12-30", "09:00"), cutoffs)).toBe(false);
  });

  it("après 21h, la première livraison MIDI est le surlendemain", () => {
    expect(earliestDeliveryDate("MIDI", atCasablanca("2026-12-30", "21:30"), cutoffs)).toBe("2027-01-01");
  });

  it("avant 21h, la première livraison MIDI est le lendemain", () => {
    expect(earliestDeliveryDate("MIDI", atCasablanca("2026-12-30", "16:00"), cutoffs)).toBe("2026-12-31");
  });
});

describe("règle SOIR (avant 14h le jour même)", () => {
  it("le 30/12 à 13h59 à Casablanca, la livraison SOIR du 30/12 est possible", () => {
    expect(isSlotAllowed("2026-12-30", "SOIR", atCasablanca("2026-12-30", "13:59"), cutoffs)).toBe(true);
  });

  it("à 14h00 pile, c'est trop tard pour le SOIR du jour", () => {
    const now = atCasablanca("2026-12-30", "14:00");
    expect(isSlotAllowed("2026-12-30", "SOIR", now, cutoffs)).toBe(false);
    expect(earliestDeliveryDate("SOIR", now, cutoffs)).toBe("2026-12-31");
  });

  it("après 14h, le SOIR du lendemain reste possible", () => {
    expect(isSlotAllowed("2026-12-31", "SOIR", atCasablanca("2026-12-30", "14:00"), cutoffs)).toBe(true);
  });

  it("une date passée n'est jamais possible", () => {
    expect(isSlotAllowed("2026-12-29", "SOIR", atCasablanca("2026-12-30", "09:00"), cutoffs)).toBe(false);
  });
});

describe("deliveryDateOptions", () => {
  it("liste les prochaines dates SOIR valides, sans passé", () => {
    const opts = deliveryDateOptions("SOIR", atCasablanca("2026-12-30", "15:00"), cutoffs, 3);
    expect(opts).toEqual(["2026-12-31", "2027-01-01", "2027-01-02"]);
  });

  it("liste les prochaines dates MIDI valides", () => {
    const opts = deliveryDateOptions("MIDI", atCasablanca("2026-12-30", "16:00"), cutoffs, 3);
    expect(opts).toEqual(["2026-12-31", "2027-01-01", "2027-01-02"]);
  });

  it("SOIR avant 14h : aujourd'hui est proposé", () => {
    const opts = deliveryDateOptions("SOIR", atCasablanca("2026-12-30", "10:00"), cutoffs, 2);
    expect(opts).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
  });
});

describe("formatDateFr", () => {
  it("formate en français", () => {
    expect(formatDateFr("2026-12-31")).toBe("jeudi 31 décembre");
  });
});
