import Image from "next/image";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  CreditCard,
  Leaf,
  MapPin,
  MessageCircle,
  Scale,
  Truck,
  Utensils,
} from "lucide-react";
import { getPublicSite } from "@/server/catalog";
import { c } from "@/lib/public-site";
import { formatDh } from "@/lib/money";
import { estimatePackPriceCents } from "@/lib/pricing";
import { toMoroccanE164Digits } from "@/lib/phone";
import { InstagramIcon } from "@/components/icons";
import { Configurator } from "@/components/site/Configurator";
import { OfferApplyButton } from "@/components/site/OfferApplyButton";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const site = await getPublicSite();
  const { settings, offers, zones, faqs } = site;

  const heroImg = site.content["hero.image"]?.imageUrl || "/photos/poulet-riz.webp";
  const heroImg2 = site.content["hero.image2"]?.imageUrl || "/photos/cheval-pdt.webp";
  const heroImg3 = site.content["hero.image3"]?.imageUrl || "/photos/boeuf-douce.webp";
  const zoneImg = site.content["zones.image"]?.imageUrl || "/photos/cheval-riz.webp";

  const waDigits = settings.whatsappPublic ? toMoroccanE164Digits(settings.whatsappPublic) : null;
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent("Bonjour NQI, je souhaite passer une commande.")}`
    : null;
  const ig = settings.instagramHandle.replace(/^@/, "");
  const districts = c(site, "zones.districts");

  const basePriceLabel = `À partir de ${formatDh(settings.basePriceCents)}`;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "FoodEstablishment",
      name: "NQI Meal Prep",
      description:
        "Meal prep à Casablanca : repas équilibrés, généreux et personnalisables, préparés chaque jour et livrés midi ou soir.",
      servesCuisine: ["Meal prep", "Cuisine saine"],
      areaServed: { "@type": "City", name: "Casablanca" },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Casablanca",
        addressCountry: "MA",
      },
      priceRange: `À partir de ${formatDh(settings.basePriceCents)}`,
      ...(waDigits ? { telephone: `+${waDigits}` } : {}),
      ...(ig ? { sameAs: [`https://instagram.com/${ig}`] } : {}),
      makesOffer: offers
        .map((o) => ({ offer: o, priceCents: estimatePackPriceCents(site.catalog, o) }))
        .filter(
          (x): x is { offer: (typeof offers)[number]; priceCents: number } => x.priceCents != null,
        )
        .map(({ offer: o, priceCents }) => ({
          "@type": "Offer",
          name: o.titleFr,
          price: priceCents / 100,
          priceCurrency: "MAD",
        })),
    },
    ...(faqs.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: f.questionFr,
              acceptedAnswer: { "@type": "Answer", text: f.answerFr },
            })),
          },
        ]
      : []),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      {/* ------------------------------------------------------------------ */}
      {/* Héros                                                              */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-orange-100 blur-3xl"
        />
        <div className="container-nqi relative grid gap-12 pb-14 pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-20 lg:pt-16">
          <div>
            <p className="eyebrow text-orange-600">
              <span className="h-1.5 w-1.5 rounded-full bg-orange" />
              {c(site, "hero.eyebrow", "Meal prep à Casablanca")}
            </p>
            <h1 className="mt-4 text-[2.35rem] font-black leading-[1.04] tracking-tight text-forest sm:text-5xl lg:text-[3.6rem]">
              {c(
                site,
                "hero.title",
                "Bien manger au quotidien, sans avoir à cuisiner.",
              )}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-forest/70 sm:text-lg">
              {c(
                site,
                "hero.subtitle",
                "Des repas équilibrés, généreux et préparés chaque jour. Tu choisis ta protéine, ton accompagnement et tes suppléments — on s'occupe du reste.",
              )}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a href="#configurateur" className="btn-primary px-7 py-4 text-base">
                {c(site, "hero.cta", "Composer mon plat")}
                <ArrowRight className="h-5 w-5" />
              </a>
              <a href="#offres" className="btn-ghost px-6 py-4 text-base">
                Voir les offres
              </a>
            </div>

            <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm font-semibold text-forest/75">
              <li className="rounded-full bg-orange-100 px-3.5 py-1.5 font-extrabold text-forest">
                {basePriceLabel}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-olive" /> Paiement à la livraison · offres à
                l&apos;avance
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-olive" /> Livraison midi &amp; soir
              </li>
            </ul>
          </div>

          {/* Collage de vraies photos NQI */}
          <div className="relative mx-auto w-full max-w-sm sm:max-w-md lg:max-w-none">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2.25rem] bg-forest shadow-float">
              <Image
                src={heroImg}
                alt="Plat NQI : source de protéine, accompagnement et légumes sautés"
                fill
                priority
                sizes="(min-width: 1024px) 520px, 90vw"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-forest/85 via-forest/30 to-transparent" />
              <p className="absolute bottom-5 left-5 right-5 text-sm font-bold text-cream">
                {c(site, "hero.visual_title", "Préparé chaque jour à Casablanca")}
              </p>
            </div>

            <div className="absolute -left-3 top-5 rounded-2xl bg-cream px-4 py-3 shadow-float sm:-left-6">
              <p className="text-[0.65rem] font-extrabold uppercase tracking-[0.16em] text-forest/50">
                À partir de
              </p>
              <p className="text-2xl font-black leading-tight text-forest">
                {formatDh(settings.basePriceCents)}
              </p>
            </div>

            <div className="absolute -bottom-6 -right-2 flex items-center gap-2.5 rounded-2xl bg-orange px-3.5 py-3 shadow-float sm:-right-5">
              <Image
                src={heroImg2}
                alt=""
                width={56}
                height={56}
                className="h-12 w-12 rounded-xl object-cover"
              />
              <div className="text-forest">
                <p className="text-xs font-black leading-tight">150 g de protéine</p>
                <p className="text-[0.7rem] font-bold">+ 200 g de glucides</p>
              </div>
            </div>

            <div className="absolute -right-2 top-8 hidden h-20 w-20 overflow-hidden rounded-full border-4 border-cream shadow-float sm:block">
              <Image
                src={heroImg3}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Bandeau promesse */}
      <section className="bg-forest text-cream">
        <div className="container-nqi flex flex-col items-center gap-2 py-6 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-lg font-black tracking-tight sm:text-xl">
            {c(site, "brand.slogan", "Mange bien. Mange copieux. Paye juste.")}
          </p>
          <p className="text-[0.7rem] font-extrabold uppercase tracking-[0.24em] text-orange">
            {c(site, "brand.signature", "BON • COPIEUX • ÉQUILIBRÉ")}
          </p>
        </div>
      </section>

      {/* Contenu d'un plat */}
      <section className="container-nqi -mt-0 pt-8">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: Scale,
              text: c(site, "facts.protein", "150 g de source de protéine mesurée cuite"),
            },
            { icon: Utensils, text: c(site, "facts.carbs", "200 g de source de glucides") },
            { icon: Leaf, text: c(site, "facts.veggies", "+ légumes sautés") },
          ].map((fact) => (
            <div
              key={fact.text}
              className="flex items-center gap-3 rounded-2xl border border-forest/10 bg-white px-4 py-3.5"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-olive-50 text-forest">
                <fact.icon className="h-5 w-5" />
              </span>
              <p className="text-sm font-bold text-forest">{fact.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Comment ça marche                                                  */}
      {/* ------------------------------------------------------------------ */}
      <section id="comment" className="scroll-mt-24 py-14 sm:py-20">
        <div className="container-nqi">
          <div className="max-w-2xl">
            <p className="eyebrow text-orange-600">Simple et rapide</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-forest sm:text-4xl">
              {c(site, "how.title", "Comment ça marche")}
            </h2>
            <p className="mt-3 text-base text-forest/65 sm:text-lg">
              {c(site, "how.subtitle", "Trois étapes, du choix du plat à la livraison.")}
            </p>
          </div>

          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              { icon: Utensils, n: "1", title: "how.step1.title", text: "how.step1.text" },
              { icon: Clock, n: "2", title: "how.step2.title", text: "how.step2.text" },
              { icon: Truck, n: "3", title: "how.step3.title", text: "how.step3.text" },
            ].map((step) => (
              <li key={step.n} className="card-nqi relative p-6">
                <span className="absolute right-5 top-5 text-5xl font-black leading-none text-forest/[0.06]">
                  0{step.n}
                </span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-orange">
                  <step.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-forest">
                  {c(site, step.title)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-forest/70">{c(site, step.text)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Configurateur                                                      */}
      {/* ------------------------------------------------------------------ */}
      <section id="configurateur" className="scroll-mt-20 bg-cream-50 pb-16 pt-4 sm:pb-20">
        <div className="container-nqi">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center text-orange-600">À toi de composer</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-forest sm:text-4xl">
              {c(site, "config.title", "Compose ton plat")}
            </h2>
            <p className="mt-3 text-base text-forest/65 sm:text-lg">
              {c(
                site,
                "config.subtitle",
                "Une protéine, un accompagnement (ou sans féculent), des légumes inclus, jusqu'à 4 suppléments. Le prix se met à jour en direct.",
              )}
            </p>
          </div>
          <div className="mt-9">
            <Configurator site={site} />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Offres                                                             */}
      {/* ------------------------------------------------------------------ */}
      {offers.length > 0 && (
        <section id="offres" className="scroll-mt-24 py-14 sm:py-20">
          <div className="container-nqi">
            <div className="max-w-2xl">
              <p className="eyebrow text-orange-600">Formules</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-forest sm:text-4xl">
                {c(site, "offers.title", "Nos offres")}
              </h2>
              <p className="mt-3 text-base text-forest/65 sm:text-lg">
                {c(
                  site,
                  "offers.subtitle",
                  "Découverte, semaine complète ou partage : choisis la formule qui te ressemble.",
                )}
              </p>
            </div>

            <div className="mt-8 grid gap-5 lg:grid-cols-3">
              {offers.map((o) => {
                const dark = o.includesDelivery;
                const estimatedCents = estimatePackPriceCents(site.catalog, o);
                const perMeal =
                  estimatedCents != null && o.mealCount > 0
                    ? Math.round(estimatedCents / o.mealCount)
                    : null;
                const presetsText = o.presets
                  .map((p) => `${p.count} ${p.family}`)
                  .join(" · ");
                return (
                  <article
                    key={o.id}
                    className={
                      dark
                        ? "relative flex flex-col rounded-[1.75rem] bg-forest p-6 text-cream shadow-float sm:p-7"
                        : "card-nqi relative flex flex-col p-6 sm:p-7"
                    }
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {o.badge && (
                        <span className="rounded-full bg-orange px-3 py-1 text-[0.68rem] font-extrabold uppercase tracking-wider text-forest">
                          {o.badge}
                        </span>
                      )}
                      {o.reservationNote && (
                        <span
                          className={
                            dark
                              ? "inline-flex items-center gap-1 rounded-full bg-cream/10 px-3 py-1 text-[0.68rem] font-bold text-cream/80"
                              : "inline-flex items-center gap-1 rounded-full bg-olive-50 px-3 py-1 text-[0.68rem] font-bold text-forest-700"
                          }
                        >
                          <Clock className="h-3 w-3" /> {o.reservationNote}
                        </span>
                      )}
                    </div>

                    <h3
                      className={
                        dark
                          ? "mt-4 text-2xl font-black tracking-tight text-cream"
                          : "mt-4 text-2xl font-black tracking-tight text-forest"
                      }
                    >
                      {o.titleFr}
                    </h3>
                    {o.subtitleFr && (
                      <p
                        className={
                          dark ? "mt-1 text-sm text-cream/70" : "mt-1 text-sm text-forest/60"
                        }
                      >
                        {o.subtitleFr}
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap items-end gap-x-2 gap-y-1">
                      {estimatedCents != null ? (
                        <>
                          <span
                            className={
                              dark
                                ? "text-3xl font-black leading-none text-cream"
                                : "text-3xl font-black leading-none text-forest"
                            }
                          >
                            {o.priceMode === "FORFAIT"
                              ? formatDh(estimatedCents)
                              : `À partir de ${formatDh(estimatedCents)}`}
                          </span>
                          <span
                            className={
                              dark ? "text-sm font-semibold text-cream/65" : "text-sm text-forest/55"
                            }
                          >
                            · {o.mealCount} repas
                            {perMeal != null && ` · soit ${formatDh(perMeal)} / repas`}
                          </span>
                        </>
                      ) : (
                        <span
                          className={
                            dark ? "text-2xl font-black text-cream" : "text-2xl font-black text-forest"
                          }
                        >
                          {o.mealCount} repas · prix selon composition
                        </span>
                      )}
                    </div>

                    {o.priceMode === "CALCULE" && (
                      <p
                        className={
                          dark
                            ? "mt-1.5 text-xs font-semibold text-cream/60"
                            : "mt-1.5 text-xs font-semibold text-forest/55"
                        }
                      >
                        Prix calculé selon la composition du panier · frais de livraison selon la
                        zone.
                      </p>
                    )}

                    {o.includesDelivery && (
                      <p className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-orange px-3 py-1 text-xs font-extrabold text-forest">
                        <Truck className="h-3.5 w-3.5" /> Livraison offerte
                      </p>
                    )}

                    {presetsText && (
                      <p
                        className={
                          dark
                            ? "mt-4 rounded-xl bg-cream/10 px-3.5 py-2.5 text-xs font-bold text-cream/85"
                            : "mt-4 rounded-xl bg-cream px-3.5 py-2.5 text-xs font-bold text-forest/75"
                        }
                      >
                        Composition indicative : {presetsText}
                      </p>
                    )}

                    {o.bullets.length > 0 && (
                      <ul className="mt-4 space-y-2 text-sm">
                        {o.bullets.map((b) => (
                          <li key={b} className="flex items-start gap-2">
                            <Check
                              className={
                                dark ? "mt-0.5 h-4 w-4 shrink-0 text-orange" : "mt-0.5 h-4 w-4 shrink-0 text-olive"
                              }
                              strokeWidth={3}
                            />
                            <span className={dark ? "text-cream/85" : "text-forest/75"}>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-auto pt-6">
                      <OfferApplyButton offerId={o.id} offerTitle={o.titleFr} />
                      <p
                        className={
                          dark
                            ? "mt-2 text-center text-[0.7rem] text-cream/55"
                            : "mt-2 text-center text-[0.7rem] text-forest/50"
                        }
                      >
                        Repas pré-remplis dans le panier — personnalisables.
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Zones et horaires                                                  */}
      {/* ------------------------------------------------------------------ */}
      <section id="livraison" className="scroll-mt-24 bg-cream-50 py-14 sm:py-20">
        <div className="container-nqi">
          <div className="max-w-2xl">
            <p className="eyebrow text-orange-600">Casablanca</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-forest sm:text-4xl">
              {c(site, "zones.title", "Zones et horaires de livraison")}
            </h2>
            <p className="mt-3 text-base text-forest/65 sm:text-lg">
              {c(site, "zones.subtitle", "Livraison à Casablanca selon la distance.")}
            </p>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="card-nqi p-6 sm:p-7">
              <h3 className="text-lg font-extrabold text-forest">Frais par zone</h3>
              <ul className="mt-4 divide-y divide-forest/10">
                {zones.map((z) => (
                  <li key={z.id} className="flex items-center justify-between gap-4 py-3.5">
                    <div>
                      <p className="font-extrabold text-forest">{z.name}</p>
                      {z.freeFromMeals != null && (
                        <p className="text-xs font-semibold text-olive">
                          Offerte à partir de {z.freeFromMeals} repas
                        </p>
                      )}
                      {z.note && <p className="text-xs text-forest/55">{z.note}</p>}
                    </div>
                    <p className="shrink-0 text-lg font-black text-forest">
                      {z.feeCents === 0 ? "Offerte" : formatDh(z.feeCents)}
                    </p>
                  </li>
                ))}
              </ul>

              {(settings.deliveryNote || districts) && (
                <div className="mt-5 rounded-2xl bg-forest px-4 py-4 text-cream">
                  {settings.deliveryNote && (
                    <p className="flex items-start gap-2 text-sm font-bold">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange" />
                      {settings.deliveryNote}
                    </p>
                  )}
                  {districts && (
                    <p className="mt-3 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-cream/65">
                      {districts}
                    </p>
                  )}
                </div>
              )}

              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-dark mt-5 w-full sm:w-auto"
                >
                  <MessageCircle className="h-4 w-4" /> Nous écrire sur WhatsApp
                </a>
              )}
            </div>

            <div className="space-y-5">
              <div className="card-nqi p-6 sm:p-7">
                <h3 className="flex items-center gap-2 text-lg font-extrabold text-forest">
                  <Clock className="h-5 w-5 text-orange" /> Horaires de commande
                </h3>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="rounded-2xl bg-cream px-4 py-3">
                    <dt className="font-extrabold text-forest">Livraison MIDI</dt>
                    <dd className="mt-0.5 text-forest/70">
                      Commande jusqu&apos;à{" "}
                      <strong className="text-forest">{settings.cutoffMidi}</strong> la veille.
                    </dd>
                  </div>
                  <div className="rounded-2xl bg-cream px-4 py-3">
                    <dt className="font-extrabold text-forest">Livraison SOIR</dt>
                    <dd className="mt-0.5 text-forest/70">
                      Commande jusqu&apos;à{" "}
                      <strong className="text-forest">{settings.cutoffSoir}</strong> le jour même.
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 text-xs text-forest/55">
                  Heures de Casablanca. Paiement à la livraison, ou à l&apos;avance pour les
                  offres.
                </p>
              </div>

              <div className="relative h-44 overflow-hidden rounded-[1.5rem] shadow-card sm:h-52">
                <Image
                  src={zoneImg}
                  alt="Plat NQI livré à Casablanca"
                  fill
                  sizes="(min-width: 1024px) 440px, 90vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest/80 via-transparent to-transparent" />
                <p className="absolute bottom-4 left-5 right-5 text-sm font-bold text-cream">
                  Préparé le jour de la livraison, à Casablanca.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* FAQ                                                                */}
      {/* ------------------------------------------------------------------ */}
      {faqs.length > 0 && (
        <section id="faq" className="scroll-mt-24 py-14 sm:py-20">
          <div className="container-nqi grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="eyebrow text-orange-600">On répond</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-forest sm:text-4xl">
                {c(site, "faq.title", "Questions fréquentes")}
              </h2>
              <p className="mt-3 text-base text-forest/65">
                Une autre question ? Écris-nous sur WhatsApp, on te répond rapidement.
              </p>
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost mt-5 px-5 py-3"
                >
                  <MessageCircle className="h-4 w-4" /> Poser ma question
                </a>
              )}
            </div>
            <div className="space-y-3">
              {faqs.map((f) => (
                <details key={f.id} className="group card-nqi px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-extrabold text-forest [&::-webkit-details-marker]:hidden">
                    {f.questionFr}
                    <ChevronDown className="h-5 w-5 shrink-0 text-orange transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-forest/70">{f.answerFr}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Contact                                                            */}
      {/* ------------------------------------------------------------------ */}
      <section id="contact" className="scroll-mt-24 pb-16 sm:pb-20">
        <div className="container-nqi">
          <div className="relative overflow-hidden rounded-[2rem] bg-forest px-6 py-10 text-cream sm:px-10 sm:py-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-orange/25 blur-3xl"
            />
            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
                  {c(site, "contact.title", "Une question ?")}
                </h2>
                <p className="mt-3 text-base text-cream/75">
                  {c(
                    site,
                    "contact.text",
                    "Commande, livraison, allergènes : écris-nous sur WhatsApp.",
                  )}
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary px-6 py-3.5"
                  >
                    <MessageCircle className="h-5 w-5" /> WhatsApp
                  </a>
                )}
                {ig && (
                  <a
                    href={`https://instagram.com/${ig}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline px-6 py-3.5"
                  >
                    <InstagramIcon className="h-5 w-5" /> @{ig}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
