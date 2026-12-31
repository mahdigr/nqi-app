import { z } from "zod";
import { toMoroccanE164Digits } from "./phone";
import { parseDhToCents } from "./money";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Champ prix en dirhams ("40", "40,5") -> centimes entiers. */
export const dhField = z
  .string()
  .trim()
  .min(1, "Prix requis")
  .transform((v, ctx) => {
    const cents = parseDhToCents(v);
    if (cents === null) {
      ctx.addIssue({ code: "custom", message: "Prix invalide (ex. 40 ou 12,5)" });
      return z.NEVER;
    }
    return cents;
  });

/** Champ prix optionnel en dirhams -> centimes ou null. */
export const optionalDhField = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (!v) return null;
    const cents = parseDhToCents(v);
    if (cents === null) {
      ctx.addIssue({ code: "custom", message: "Prix invalide (ex. 165 ou 12,5)" });
      return z.NEVER;
    }
    return cents;
  });

export const phoneField = z
  .string()
  .trim()
  .min(1, "Numéro requis")
  .refine((v) => toMoroccanE164Digits(v) !== null, "Numéro marocain invalide (ex. 06 12 34 56 78)");

export const isoDateField = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide");

export const slotField = z.enum(["MIDI", "SOIR"]);

export const hhmmField = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide (format HH:MM)");

// ---------------------------------------------------------------------------
// Panier & commande (site public + commande manuelle admin)
// ---------------------------------------------------------------------------

export const cartLineSchema = z.object({
  key: z.string().min(1).max(64),
  proteinId: z.string().min(1).max(64),
  carbId: z.string().min(1).max(64),
  supplements: z
    .array(
      z.object({
        supplementId: z.string().min(1).max(64),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .max(20),
  quantity: z.number().int().min(1).max(99),
});

export type CartLineValidated = z.infer<typeof cartLineSchema>;

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Indique ton nom complet").max(80),
  customerPhone: phoneField,
  addressLine: z.string().trim().min(5, "Adresse trop courte").max(400),
  zoneId: z.string().min(1, "Choisis ta zone de livraison"),
  deliveryDate: isoDateField,
  slot: slotField,
  note: z.string().trim().max(600, "Note trop longue (600 caractères max)").optional().default(""),
  lines: z
    .array(cartLineSchema)
    .min(1, "Le panier est vide")
    .max(40, "Trop de plats dans une seule commande"),
  offerId: z.string().min(1).max(64).nullable().optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

// ---------------------------------------------------------------------------
// Admin — carte
// ---------------------------------------------------------------------------

export const proteinSchema = z.object({
  id: z.string().min(1).optional(),
  family: z.string().trim().min(1, "Famille requise (ex. Poulet)").max(40),
  nameFr: z.string().trim().min(1, "Nom requis").max(80),
  nameAr: z.string().trim().max(80).optional().default(""),
  descriptionFr: z.string().trim().max(400).optional().default(""),
  imageUrl: z.string().trim().max(300).optional().default(""),
  priceDelta: dhField,
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export const carbSchema = z.object({
  id: z.string().min(1).optional(),
  nameFr: z.string().trim().min(1, "Nom requis").max(80),
  nameAr: z.string().trim().max(80).optional().default(""),
  descriptionFr: z.string().trim().max(400).optional().default(""),
  imageUrl: z.string().trim().max(300).optional().default(""),
  priceDelta: dhField,
  isNoStarch: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export const vegetableSchema = z.object({
  id: z.string().min(1).optional(),
  nameFr: z.string().trim().min(1, "Nom requis").max(80),
  nameAr: z.string().trim().max(80).optional().default(""),
  imageUrl: z.string().trim().max(300).optional().default(""),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export const supplementSchema = z.object({
  id: z.string().min(1).optional(),
  nameFr: z.string().trim().min(1, "Nom requis").max(80),
  nameAr: z.string().trim().max(80).optional().default(""),
  descriptionFr: z.string().trim().max(400).optional().default(""),
  imageUrl: z.string().trim().max(300).optional().default(""),
  price: dhField,
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export const offerPresetSchema = z.object({
  family: z.string().trim().min(1).max(40),
  count: z.coerce.number().int().min(1).max(40),
});

export const offerSchema = z.object({
  id: z.string().min(1).optional(),
  titleFr: z.string().trim().min(1, "Titre requis").max(100),
  titleAr: z.string().trim().max(100).optional().default(""),
  subtitleFr: z.string().trim().max(200).optional().default(""),
  badge: z.string().trim().max(60).optional().default(""),
  bulletsText: z.string().trim().max(800).optional().default(""), // une puce par ligne
  mealCount: z.coerce.number().int().min(1, "Nombre de repas requis").max(60),
  priceMode: z.enum(["FORFAIT", "CALCULE"]),
  price: optionalDhField,
  includesDelivery: z.boolean().optional().default(false),
  reservationNote: z.string().trim().max(160).optional().default(""),
  imageUrl: z.string().trim().max(300).optional().default(""),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
  presets: z.array(offerPresetSchema).max(15).optional().default([]),
});

export const zoneSchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().trim().min(1, "Nom de zone requis").max(80),
  fee: dhField,
  freeFromMeals: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1 || n > 99) {
        ctx.addIssue({ code: "custom", message: "Nombre de repas invalide" });
        return z.NEVER;
      }
      return n;
    }),
  note: z.string().trim().max(160).optional().default(""),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

// ---------------------------------------------------------------------------
// Admin — réglages, contenu, WhatsApp
// ---------------------------------------------------------------------------

export const settingsSchema = z.object({
  basePrice: dhField,
  maxSupplements: z.coerce.number().int().min(0, "0 à 10").max(10, "0 à 10"),
  cutoffMidi: hhmmField,
  cutoffSoir: hhmmField,
  acceptingOrders: z.boolean().optional().default(true),
  instagramHandle: z.string().trim().max(80).optional().default(""),
  whatsappPublic: z
    .string()
    .trim()
    .max(30)
    .refine((v) => v === "" || toMoroccanE164Digits(v) !== null, "Numéro WhatsApp public invalide")
    .optional()
    .default(""),
  deliveryNote: z.string().trim().max(200).optional().default(""),
});

export const faqSchema = z.object({
  id: z.string().min(1).optional(),
  questionFr: z.string().trim().min(3, "Question requise").max(300),
  answerFr: z.string().trim().min(3, "Réponse requise").max(1500),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const contentSchema = z.object({
  key: z.string().min(1).max(80),
  valueFr: z.string().trim().max(2000).optional().default(""),
  imageUrl: z.string().trim().max(300).optional().default(""),
});

export const recipientSchema = z.object({
  role: z.enum(["CUISINE", "LIVREUR", "GERANT"]),
  label: z.string().trim().min(1, "Libellé requis").max(60),
  phone: z
    .string()
    .trim()
    .min(1, "Numéro requis")
    .refine((v) => toMoroccanE164Digits(v) !== null, "Numéro marocain invalide"),
  templateName: z
    .string()
    .trim()
    .min(1, "Nom du modèle requis")
    .max(80)
    .regex(/^[a-z0-9_]+$/, "Nom du modèle en minuscules, chiffres et _ uniquement"),
  language: z.string().trim().min(2).max(10).optional().default("fr"),
  isActive: z.boolean().optional().default(true),
});

export const orderStatusSchema = z.enum([
  "NOUVELLE",
  "CONFIRMEE",
  "EN_PREPARATION",
  "PRETE",
  "EN_LIVRAISON",
  "LIVREE",
  "ANNULEE",
]);

export const statusUpdateSchema = z.object({
  orderId: z.string().min(1),
  status: orderStatusSchema,
  note: z.string().trim().max(300).optional().default(""),
});

export const cancelOrderSchema = z.object({
  orderId: z.string().min(1),
  reason: z.string().trim().max(300).optional().default(""),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail invalide"),
  password: z.string().min(1, "Mot de passe requis").max(200),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Mot de passe actuel requis"),
    newPassword: z.string().min(8, "8 caractères minimum").max(200),
    confirmPassword: z.string().min(1, "Confirme le nouveau mot de passe"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Les deux mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });
