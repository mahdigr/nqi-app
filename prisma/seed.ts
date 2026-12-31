/**
 * Données de départ NQI (idempotent : on peut relancer `npm run db:seed` sans risque,
 * les modifications faites dans l'admin ne sont jamais écrasées).
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL manquant");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const createOnly = { update: {} } as const;

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || !password) {
    console.warn("⚠ ADMIN_EMAIL / ADMIN_PASSWORD absents : aucun compte admin créé");
    return;
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("• admin déjà présent :", email);
    return;
  }
  await prisma.user.create({
    data: {
      email,
      name: "Administrateur NQI",
      passwordHash: await bcrypt.hash(password, 12),
      role: "ADMIN",
      isActive: true,
    },
  });
  console.log("✓ compte admin créé :", email);
}

async function seedSettings() {
  await prisma.settings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      basePriceCents: 4000,
      maxSupplements: 4,
      cutoffMidi: "21:00",
      cutoffSoir: "14:00",
      timezone: "Africa/Casablanca",
      acceptingOrders: true,
      currency: "MAD",
      instagramHandle: "nqi.mealprep",
      whatsappPublic: "0722455354",
      deliveryNote: "Au-delà de 9 km : nous contacter",
    },
    update: {},
  });
  console.log("✓ réglages");
}

async function seedMenu() {
  const proteins = [
    {
      slug: "poulet-herbes-citron",
      family: "Poulet",
      nameFr: "Poulet herbes & citron",
      descriptionFr: "Poulet aux herbes fraîches et au citron.",
      priceDeltaCents: 0,
      sortOrder: 1,
    },
    {
      slug: "poulet-paprika-ail",
      family: "Poulet",
      nameFr: "Poulet paprika & ail",
      descriptionFr: "Poulet au paprika et à l'ail.",
      priceDeltaCents: 0,
      sortOrder: 2,
    },
    {
      slug: "poulet-curry-doux",
      family: "Poulet",
      nameFr: "Poulet curry doux",
      descriptionFr: "Poulet au curry doux.",
      priceDeltaCents: 0,
      sortOrder: 3,
    },
    {
      slug: "cheval-hache",
      family: "Cheval",
      nameFr: "Cheval haché",
      descriptionFr: "Viande hachée de cheval.",
      priceDeltaCents: 0,
      sortOrder: 4,
    },
    {
      slug: "boeuf-hache",
      family: "Bœuf",
      nameFr: "Bœuf haché",
      descriptionFr: "Viande hachée de bœuf.",
      priceDeltaCents: 1500,
      sortOrder: 5,
    },
  ];
  for (const p of proteins) {
    await prisma.protein.upsert({ where: { slug: p.slug }, create: { ...p, isActive: true }, update: {} });
  }

  const carbs = [
    { slug: "riz-herbes", nameFr: "Riz aux herbes", priceDeltaCents: 0, sortOrder: 1 },
    { slug: "riz-curcuma", nameFr: "Riz curcuma", priceDeltaCents: 0, sortOrder: 2 },
    { slug: "pdt-paprika-ail", nameFr: "Pommes de terre paprika & ail", priceDeltaCents: 0, sortOrder: 3 },
    { slug: "patate-douce", nameFr: "Patate douce", priceDeltaCents: 0, sortOrder: 4 },
    {
      slug: "sans-feculent",
      nameFr: "Sans féculent",
      descriptionFr: "Plus de légumes.",
      priceDeltaCents: 0,
      isNoStarch: true,
      sortOrder: 5,
    },
  ];
  for (const c of carbs) {
    await prisma.carb.upsert({
      where: { slug: c.slug },
      create: { ...c, isNoStarch: c.isNoStarch ?? false, isActive: true },
      update: {},
    });
  }

  const vegetables = [
    { slug: "courgette", nameFr: "Courgette", sortOrder: 1 },
    { slug: "haricot-vert", nameFr: "Haricot vert", sortOrder: 2 },
    { slug: "carotte", nameFr: "Carotte", sortOrder: 3 },
  ];
  for (const v of vegetables) {
    await prisma.vegetable.upsert({ where: { slug: v.slug }, create: { ...v, isActive: true }, update: {} });
  }

  const supplements = [
    { slug: "supplement-poulet", nameFr: "Supplément poulet", priceCents: 1000, sortOrder: 1 },
    { slug: "supplement-cheval", nameFr: "Supplément cheval", priceCents: 1000, sortOrder: 2 },
    { slug: "supplement-boeuf", nameFr: "Supplément bœuf", priceCents: 1500, sortOrder: 3 },
    { slug: "supplement-riz", nameFr: "Supplément riz", priceCents: 500, sortOrder: 4 },
    {
      slug: "supplement-pdt",
      nameFr: "Supplément pommes de terre",
      priceCents: 500,
      sortOrder: 5,
    },
    {
      slug: "supplement-patate-douce",
      nameFr: "Supplément patate douce",
      priceCents: 500,
      sortOrder: 6,
    },
  ];
  for (const s of supplements) {
    await prisma.supplement.upsert({
      where: { slug: s.slug },
      create: { ...s, descriptionFr: "Portion supplémentaire", isActive: true },
      update: {},
    });
  }
  console.log("✓ carte : protéines, glucides, légumes, suppléments");
}

async function seedOffers() {
  const offers = [
    {
      slug: "decouverte",
      titleFr: "Offre Découverte",
      subtitleFr: "Pour découvrir NQI",
      badge: "3 REPAS AU CHOIX",
      bullets: ["Trois repas au choix", "Paiement à l'avance", "Différentes protéines possibles"],
      mealCount: 3,
      priceMode: "CALCULE" as const,
      priceCents: null,
      includesDelivery: false,
      reservationNote: "Paiement à l'avance",
      sortOrder: 1,
      presets: [
        { family: "Poulet", count: 2, sortOrder: 1 },
        { family: "Bœuf", count: 1, sortOrder: 2 },
      ],
    },
    {
      slug: "semaine",
      titleFr: "Menu de la semaine",
      subtitleFr: "Formule repas / jour",
      badge: "5 REPAS",
      bullets: [] as string[],
      mealCount: 5,
      priceMode: "CALCULE" as const,
      priceCents: null,
      includesDelivery: false,
      reservationNote: "Paiement à l'avance",
      sortOrder: 2,
      presets: [
        { family: "Poulet", count: 2, sortOrder: 1 },
        { family: "Cheval", count: 2, sortOrder: 2 },
        { family: "Bœuf", count: 1, sortOrder: 3 },
      ],
    },
    {
      slug: "partage",
      titleFr: "NQI Partage",
      subtitleFr: "Pour les couples, les familles et les équipes au bureau",
      badge: "10 REPAS",
      bullets: [
        "Plusieurs repas dans une même commande",
        "Paiement à l'avance",
        "Frais de livraison selon la zone",
      ],
      mealCount: 10,
      priceMode: "CALCULE" as const,
      priceCents: null,
      includesDelivery: false,
      reservationNote: "Paiement à l'avance",
      sortOrder: 3,
      presets: [
        { family: "Poulet", count: 4, sortOrder: 1 },
        { family: "Cheval", count: 4, sortOrder: 2 },
        { family: "Bœuf", count: 2, sortOrder: 3 },
      ],
    },
  ];

  for (const o of offers) {
    const { presets, ...data } = o;
    const existing = await prisma.offer.findUnique({ where: { slug: o.slug } });
    if (existing) continue;
    await prisma.offer.create({
      data: {
        ...data,
        isActive: true,
        presets: { create: presets },
      },
    });
  }
  console.log("✓ offres");
}

async function seedZones() {
  const zones = [
    { id: "zone-0-3", name: "0 – 3 km", feeCents: 1000, sortOrder: 1 },
    { id: "zone-3-6", name: "3 – 6 km", feeCents: 1500, sortOrder: 2 },
    { id: "zone-6-9", name: "6 – 9 km", feeCents: 2000, sortOrder: 3 },
  ];
  for (const z of zones) {
    await prisma.deliveryZone.upsert({ where: { id: z.id }, create: { ...z, isActive: true }, update: {} });
  }
  console.log("✓ zones de livraison");
}

async function seedRecipients() {
  const recipients = [
    { role: "CUISINE" as const, label: "Cuisine", templateName: "nqi_cuisine", phone: "0722455354" },
    { role: "LIVREUR" as const, label: "Livreur", templateName: "nqi_livreur", phone: "0663722063" },
    { role: "GERANT" as const, label: "Gérant", templateName: "nqi_gerant", phone: "0660733225" },
  ];
  for (const r of recipients) {
    await prisma.whatsAppRecipient.upsert({
      where: { role: r.role },
      create: { ...r, language: "fr", isActive: true },
      update: {},
    });
  }
  console.log("✓ destinataires WhatsApp");
}

async function seedContent() {
  const blocks: { key: string; valueFr: string }[] = [
    { key: "brand.promise", valueFr: "Bien manger au quotidien, sans avoir à cuisiner" },
    { key: "brand.signature", valueFr: "BON • COPIEUX • ÉQUILIBRÉ" },
    { key: "brand.slogan", valueFr: "Mange bien. Mange copieux. Paye juste." },
    { key: "hero.eyebrow", valueFr: "Meal prep à Casablanca" },
    { key: "hero.title", valueFr: "Bien manger au quotidien, sans avoir à cuisiner." },
    {
      key: "hero.subtitle",
      valueFr:
        "Des repas équilibrés, généreux et préparés chaque jour. Tu choisis ta protéine, ton accompagnement et tes suppléments — on s'occupe du reste.",
    },
    { key: "hero.cta", valueFr: "Composer mon plat" },
    { key: "hero.price_note", valueFr: "À partir de 40 DH" },
    { key: "hero.visual_title", valueFr: "Préparé chaque jour à Casablanca" },
    {
      key: "zones.districts",
      valueFr: "OULFA • HAY HASSANI • SIDI MAAROUF • ZÉNITH • CFC",
    },
    { key: "facts.protein", valueFr: "150 g de source de protéine mesurée cuite" },
    { key: "facts.carbs", valueFr: "200 g de source de glucides" },
    { key: "facts.veggies", valueFr: "+ légumes sautés" },
    { key: "how.title", valueFr: "Comment ça marche" },
    { key: "how.subtitle", valueFr: "Trois étapes, du choix du plat à la livraison." },
    { key: "how.step1.title", valueFr: "Compose ton plat" },
    {
      key: "how.step1.text",
      valueFr:
        "Choisis une protéine, un accompagnement ou « sans féculent » (plus de légumes), et jusqu'à 4 suppléments.",
    },
    { key: "how.step2.title", valueFr: "Commande avant l'heure limite" },
    {
      key: "how.step2.text",
      valueFr:
        "Livraison MIDI : commande avant 21h la veille. Livraison SOIR : commande avant 14h le jour même (heure de Casablanca).",
    },
    { key: "how.step3.title", valueFr: "On prépare, on livre" },
    {
      key: "how.step3.text",
      valueFr:
        "Repas préparés chaque jour et livrés à Casablanca. Plats à l'unité payés à la livraison, offres à l'avance.",
    },
    { key: "config.title", valueFr: "Compose ton plat" },
    {
      key: "config.subtitle",
      valueFr:
        "Une protéine, un accompagnement (ou sans féculent), des légumes inclus, jusqu'à 4 suppléments. Le prix se met à jour en direct.",
    },
    { key: "offers.title", valueFr: "Nos offres" },
    {
      key: "offers.subtitle",
      valueFr: "Découverte, semaine complète ou partage : choisis la formule qui te ressemble.",
    },
    { key: "zones.title", valueFr: "Zones et horaires de livraison" },
    { key: "zones.subtitle", valueFr: "Livraison à Casablanca selon la distance." },
    { key: "faq.title", valueFr: "Questions fréquentes" },
    { key: "contact.title", valueFr: "Une question ?" },
    { key: "contact.text", valueFr: "Commande, livraison, allergènes : écris-nous sur WhatsApp." },
    { key: "footer.text", valueFr: "NQI Meal Prep — Casablanca" },
  ];
  for (const b of blocks) {
    await prisma.contentBlock.upsert({ where: { key: b.key }, create: b, update: {} });
  }

  // Visuels réels de la page d'accueil (photos de plats NQI).
  const images: { key: string; imageUrl: string }[] = [
    { key: "hero.image", imageUrl: "/photos/poulet-riz.webp" },
    { key: "hero.image2", imageUrl: "/photos/cheval-pdt.webp" },
    { key: "hero.image3", imageUrl: "/photos/boeuf-douce.webp" },
  ];
  for (const img of images) {
    await prisma.contentBlock.upsert({
      where: { key: img.key },
      create: { key: img.key, imageUrl: img.imageUrl, valueFr: "" },
      update: {},
    });
  }

  const faqs = [
    {
      id: "faq-01",
      questionFr: "Comment composer mon plat ?",
      answerFr:
        "Choisis une protéine (poulet, cheval ou bœuf), un accompagnement ou « sans féculent » (plus de légumes), et jusqu'à 4 suppléments. Les légumes sont inclus. Le prix se met à jour en direct.",
      sortOrder: 1,
    },
    {
      id: "faq-02",
      questionFr: "Jusqu'à quand puis-je commander ?",
      answerFr:
        "Pour une livraison MIDI : avant 21h la veille. Pour une livraison SOIR : avant 14h le jour même (heure de Casablanca).",
      sortOrder: 2,
    },
    {
      id: "faq-03",
      questionFr: "Quelles sont les zones et les frais de livraison ?",
      answerFr:
        "Casablanca : 10 DH de 0 à 3 km, 15 DH de 3 à 6 km, 20 DH de 6 à 9 km. Au-delà de 9 km, contacte-nous sur WhatsApp.",
      sortOrder: 3,
    },
    {
      id: "faq-04",
      questionFr: "Comment se passe le paiement ?",
      answerFr:
        "Les plats à l'unité se paient à la livraison (espèces). Les offres (Découverte, Menu de la semaine, NQI Partage) se paient à l'avance. Aucun paiement en ligne.",
      sortOrder: 4,
    },
    {
      id: "faq-05",
      questionFr: "Puis-je commander plusieurs repas ?",
      answerFr:
        "Oui : ajoute autant de plats que tu veux au panier, ou choisis une offre (Découverte 3 repas, Menu de la semaine 5 repas, NQI Partage 10 repas).",
      sortOrder: 5,
    },
    {
      id: "faq-06",
      questionFr: "Que contient un plat NQI ?",
      answerFr:
        "150 g de source de protéine mesurée cuite, 200 g de source de glucides (ou plus de légumes si tu choisis « sans féculent ») et des légumes sautés.",
      sortOrder: 6,
    },
  ];
  for (const f of faqs) {
    await prisma.faqItem.upsert({ where: { id: f.id }, create: { ...f, isActive: true }, update: {} });
  }
  console.log("✓ textes de la page + FAQ");
}

async function main() {
  await seedAdmin();
  await seedSettings();
  await seedMenu();
  await seedOffers();
  await seedZones();
  await seedRecipients();
  await seedContent();
  console.log("\nSeed terminé.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
