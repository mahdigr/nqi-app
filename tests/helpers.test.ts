import { describe, expect, it } from "vitest";
import { centsToDhInput, formatDh, parseDhToCents } from "../src/lib/money";
import { normalizeMoroccanPhone, toMoroccanE164Digits } from "../src/lib/phone";
import { checkoutSchema, dhField, phoneField } from "../src/lib/validation";

describe("money", () => {
  it("formate les centimes en dirhams", () => {
    expect(formatDh(4000)).toBe("40 DH");
    expect(formatDh(4050)).toBe("40,5 DH");
    expect(formatDh(0)).toBe("0 DH");
  });
  it("convertit les dirhams saisis en centimes", () => {
    expect(parseDhToCents("40")).toBe(4000);
    expect(parseDhToCents("40,5")).toBe(4050);
    expect(parseDhToCents("40.50")).toBe(4050);
    expect(parseDhToCents("0")).toBe(0);
    expect(parseDhToCents("-1")).toBeNull();
    expect(parseDhToCents("abc")).toBeNull();
    expect(parseDhToCents("")).toBeNull();
  });
  it("centsToDhInput", () => {
    expect(centsToDhInput(1500)).toBe("15");
    expect(centsToDhInput(1250)).toBe("12,5");
    expect(centsToDhInput(null)).toBe("");
  });
  it("dhField zod", () => {
    expect(dhField.parse("15,5")).toBe(1550);
    expect(dhField.safeParse("").success).toBe(false);
    expect(dhField.safeParse("x").success).toBe(false);
  });
});

describe("phone", () => {
  it("normalise les numéros marocains", () => {
    expect(toMoroccanE164Digits("07 22 45 53 54")).toBe("212722455354");
    expect(toMoroccanE164Digits("+212 6 12 34 56 78")).toBe("212612345678");
    expect(toMoroccanE164Digits("0612345678")).toBe("212612345678");
    expect(normalizeMoroccanPhone("0722455354")).toBe("+212 7 22 45 53 54");
  });
  it("refuse les numéros invalides", () => {
    expect(toMoroccanE164Digits("12345")).toBeNull();
    expect(toMoroccanE164Digits("0123456789")).toBeNull();
    expect(toMoroccanE164Digits("06123456789")).toBeNull();
  });
  it("phoneField zod", () => {
    expect(phoneField.safeParse("06 12 34 56 78").success).toBe(true);
    expect(phoneField.safeParse("123").success).toBe(false);
  });
});

describe("checkoutSchema", () => {
  const valid = {
    customerName: "Amine Test",
    customerPhone: "06 12 34 56 78",
    addressLine: "12 rue des Tests, Casablanca",
    zoneId: "zone-0-3",
    deliveryDate: "2026-12-31",
    slot: "MIDI",
    note: "",
    offerId: null,
    lines: [
      {
        key: "l1",
        proteinId: "p1",
        carbId: "c1",
        supplements: [{ supplementId: "s1", quantity: 1 }],
        quantity: 2,
      },
    ],
  };

  it("accepte une commande valide", () => {
    const parsed = checkoutSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it("refuse un panier vide, un téléphone invalide, une date mal formée", () => {
    expect(checkoutSchema.safeParse({ ...valid, lines: [] }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...valid, customerPhone: "abc" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...valid, deliveryDate: "31/12/2026" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...valid, slot: "NUIT" }).success).toBe(false);
  });
});
