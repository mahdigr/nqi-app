import { describe, expect, it } from "vitest";
import {
  WHATSAPP_TEMPLATE_DOCS,
  buildTemplateVariables,
  compositionText,
  isWhatsAppEnvConfigured,
  sanitizeVariable,
  sendWhatsAppTemplate,
  type WhatsAppOrderSnapshot,
} from "../src/lib/whatsapp";

const order: WhatsAppOrderSnapshot = {
  orderNumber: 42,
  customerName: "Amine Benali",
  customerPhone: "212612345678",
  addressLine: "Rue 12, résidence Al Manar,\nAppartement 5, 3e étage\nOulfa",
  zoneName: "0 – 3 km",
  deliveryDate: "2026-12-31",
  slot: "SOIR",
  note: "Sans piment,\nmerci de sonner à l'entrée B",
  totalCents: 9500,
  hasOffer: false,
  items: [
    {
      proteinName: "Poulet herbes & citron",
      carbName: "Riz aux herbes",
      noStarch: false,
      quantity: 2,
      supplements: [{ name: "Supplément bœuf", quantity: 1 }],
    },
    {
      proteinName: "Bœuf haché",
      carbName: "Sans féculent",
      noStarch: true,
      quantity: 1,
      supplements: [],
    },
  ],
};

describe("sanitizeVariable", () => {
  it("supprime retours à la ligne, tabulations et espaces multiples", () => {
    expect(sanitizeVariable("  Rue 12,\n\nAppartement 5,\t3e étage  ")).toBe(
      "Rue 12, Appartement 5, 3e étage",
    );
  });

  it("tronque les textes trop longs (900 caractères)", () => {
    expect(sanitizeVariable("a".repeat(2000))).toHaveLength(900);
  });
});

describe("compositionText", () => {
  it("décrit les plats, quantités, sans féculent et suppléments", () => {
    const text = compositionText(order);
    expect(text).toBe(
      "2 × Poulet herbes & citron + Riz aux herbes (+ 1 × Supplément bœuf) | Bœuf haché + Sans féculent (sans féculent, plus de légumes)",
    );
  });
});

describe("buildTemplateVariables", () => {
  const roles = ["CUISINE", "LIVREUR", "GERANT"] as const;

  it.each(roles)("%s : aucune variable ne contient de retour à la ligne", (role) => {
    const vars = buildTemplateVariables(role, order);
    expect(vars.length).toBe(WHATSAPP_TEMPLATE_DOCS[role].variables.length);
    for (const v of vars) {
      expect(v).not.toMatch(/[\r\n\t]/);
      expect(v.length).toBeGreaterThan(0);
    }
  });

  it("CUISINE : numéro, date, créneau, composition, quantité, notes", () => {
    const vars = buildTemplateVariables("CUISINE", order);
    expect(vars[0]).toBe("42");
    expect(vars[1]).toMatch(/décembre/i);
    expect(vars[2]).toBe("Soir");
    expect(vars[3]).toContain("Poulet herbes & citron + Riz aux herbes");
    expect(vars[4]).toBe("3 repas");
    expect(vars[5]).toBe("Sans piment, merci de sonner à l'entrée B");
  });

  it("LIVREUR : nom, téléphone, adresse sur une ligne, zone, créneau, montant", () => {
    const vars = buildTemplateVariables("LIVREUR", order);
    expect(vars[0]).toBe("Amine Benali");
    expect(vars[1]).toBe("212612345678");
    expect(vars[2]).toBe("Rue 12, résidence Al Manar, Appartement 5, 3e étage Oulfa");
    expect(vars[3]).toBe("0 – 3 km");
    expect(vars[4]).toMatch(/Soir$/);
    expect(vars[5]).toBe("95 DH à encaisser");
  });

  it("GERANT : 7 variables dont la note", () => {
    const vars = buildTemplateVariables("GERANT", order);
    expect(vars).toHaveLength(7);
    expect(vars[0]).toBe("42");
    expect(vars[2]).toBe("Amine Benali — 212612345678");
    expect(vars[5]).toBe("95 DH — paiement à la livraison");
    expect(vars[6]).toBe("Sans piment, merci de sonner à l'entrée B");
  });

  it("note vide → « Aucune »", () => {
    const vars = buildTemplateVariables("CUISINE", { ...order, note: null });
    expect(vars[5]).toBe("Aucune");
  });

  it("commande avec offre : paiement indiqué à l'avance (livreur et gérant)", () => {
    const withOffer = { ...order, hasOffer: true };
    expect(buildTemplateVariables("LIVREUR", withOffer)[5]).toBe("95 DH — payé à l'avance");
    expect(buildTemplateVariables("GERANT", withOffer)[5]).toBe("95 DH — paiement à l'avance");
  });
});

describe("sendWhatsAppTemplate", () => {
  it("sans clés API : renvoie NON_CONFIGURE sans appel réseau", async () => {
    let called = false;
    const res = await sendWhatsAppTemplate({
      toDigits: "212612345678",
      templateName: "nqi_cuisine",
      language: "fr",
      variables: ["a", "b"],
      env: { token: "", phoneNumberId: "" },
      fetchImpl: (async () => {
        called = true;
        return new Response("{}");
      }) as typeof fetch,
    });
    expect(called).toBe(false);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errorCode).toBe("NON_CONFIGURE");
  });

  it("envoie le bon corps de requête (paramètres texte assainis)", async () => {
    let captured: { url: string; body: unknown; auth: string | null } | null = null;
    const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      captured = {
        url: String(input),
        body: JSON.parse(String(init?.body)),
        auth: new Headers(init?.headers).get("Authorization"),
      };
      return new Response(JSON.stringify({ messages: [{ id: "wamid.123" }] }), { status: 200 });
    }) as typeof fetch;

    const res = await sendWhatsAppTemplate({
      toDigits: "212612345678",
      templateName: "nqi_cuisine",
      language: "fr",
      variables: ["ligne 1\nligne 2", "ok"],
      env: { token: "tok", phoneNumberId: "12345", apiVersion: "v23.0" },
      fetchImpl: fakeFetch,
    });

    expect(res).toEqual({ ok: true, messageId: "wamid.123" });
    expect(captured).not.toBeNull();
    const c = captured!;
    expect(c.url).toBe("https://graph.facebook.com/v23.0/12345/messages");
    expect(c.auth).toBe("Bearer tok");
    const body = c.body as {
      to: string;
      type: string;
      template: {
        name: string;
        language: { code: string };
        components: { type: string; parameters: { type: string; text: string }[] }[];
      };
    };
    expect(body.to).toBe("212612345678");
    expect(body.type).toBe("template");
    expect(body.template.name).toBe("nqi_cuisine");
    expect(body.template.language.code).toBe("fr");
    expect(body.template.components[0].parameters).toEqual([
      { type: "text", text: "ligne 1 ligne 2" },
      { type: "text", text: "ok" },
    ]);
  });

  it("erreur HTTP de l'API : renvoie ECHEC avec code et message", async () => {
    const fakeFetch = (async () =>
      new Response(JSON.stringify({ error: { code: 132000, message: "Number of parameters mismatch" } }), {
        status: 400,
      })) as typeof fetch;
    const res = await sendWhatsAppTemplate({
      toDigits: "212612345678",
      templateName: "nqi_cuisine",
      language: "fr",
      variables: ["x"],
      env: { token: "tok", phoneNumberId: "12345" },
      fetchImpl: fakeFetch,
    });
    expect(res).toEqual({
      ok: false,
      errorCode: "132000",
      errorMessage: "Number of parameters mismatch",
    });
  });

  it("erreur réseau : ne lance pas d'exception", async () => {
    const fakeFetch = (async () => {
      throw new Error("ECONNRESET");
    }) as typeof fetch;
    const res = await sendWhatsAppTemplate({
      toDigits: "212612345678",
      templateName: "nqi_cuisine",
      language: "fr",
      variables: ["x"],
      env: { token: "tok", phoneNumberId: "12345" },
      fetchImpl: fakeFetch,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorCode).toBe("RESEAU");
      expect(res.errorMessage).toBe("ECONNRESET");
    }
  });
});

describe("isWhatsAppEnvConfigured", () => {
  it("vrai seulement si le jeton ET l'identifiant du numéro sont présents", () => {
    expect(isWhatsAppEnvConfigured({ token: "t", phoneNumberId: "p" })).toBe(true);
    expect(isWhatsAppEnvConfigured({ token: "", phoneNumberId: "p" })).toBe(false);
    expect(isWhatsAppEnvConfigured({ token: "t", phoneNumberId: "" })).toBe(false);
    expect(isWhatsAppEnvConfigured({})).toBe(false);
  });
});
