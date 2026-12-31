import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin, MessageCircle } from "lucide-react";
import { InstagramIcon } from "@/components/icons";
import type { PublicSite } from "@/lib/public-site";
import { c } from "@/lib/public-site";
import { displayPhone, toMoroccanE164Digits } from "@/lib/phone";
import { formatDh } from "@/lib/money";

export function SiteFooter({ site }: { site: PublicSite }) {
  const waDigits = site.settings.whatsappPublic
    ? toMoroccanE164Digits(site.settings.whatsappPublic)
    : null;
  const waHref = waDigits ? `https://wa.me/${waDigits}` : null;
  const ig = site.settings.instagramHandle.replace(/^@/, "");
  const districts = c(site, "zones.districts");

  return (
    <footer className="mt-auto bg-forest pb-24 text-cream md:pb-0">
      <div className="container-nqi grid gap-10 py-12 md:grid-cols-12 md:py-16">
        <div className="md:col-span-5">
          <div className="flex items-center gap-3">
            <Image
              src="/brand/logo-nqi-128.png"
              alt="NQI Meal Prep"
              width={56}
              height={56}
              className="h-14 w-14 rounded-full"
            />
            <span className="leading-none">
              <span className="block text-3xl font-black tracking-tight">NQI</span>
              <span className="block text-[0.65rem] font-bold tracking-[0.28em] text-cream/70">
                MEAL PREP
              </span>
            </span>
          </div>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-cream/75">
            {c(site, "footer.text", "NQI Meal Prep — Casablanca")}
          </p>
          <p className="mt-3 text-base font-extrabold text-orange">
            {c(site, "brand.slogan", "Mange bien. Mange copieux. Paye juste.")}
          </p>
        </div>

        <div className="md:col-span-4">
          <h3 className="eyebrow text-orange">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm">
            {waHref && (
              <li>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 font-semibold text-cream hover:text-orange"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream/10">
                    <MessageCircle className="h-4 w-4" />
                  </span>
                  WhatsApp · {displayPhone(site.settings.whatsappPublic)}
                </a>
              </li>
            )}
            {ig && (
              <li>
                <a
                  href={`https://instagram.com/${ig}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 font-semibold text-cream hover:text-orange"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream/10">
                    <InstagramIcon className="h-4 w-4" />
                  </span>
                  Instagram · @{ig}
                </a>
              </li>
            )}
          </ul>
          <h3 className="eyebrow mt-7 text-orange">Zones desservies</h3>
          <p className="mt-3 flex items-start gap-2 text-xs font-semibold leading-relaxed tracking-wide text-cream/75">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange" />
            <span>{districts || "Casablanca"}</span>
          </p>
        </div>

        <div className="md:col-span-3">
          <h3 className="eyebrow text-orange">Liens</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
            <li>
              <a href="/#configurateur" className="hover:text-orange">
                Composer mon plat
              </a>
            </li>
            <li>
              <a href="/#offres" className="hover:text-orange">
                Nos offres
              </a>
            </li>
            <li>
              <a href="/#livraison" className="hover:text-orange">
                Zones et horaires
              </a>
            </li>
            <li>
              <a href="/#faq" className="hover:text-orange">
                Questions fréquentes
              </a>
            </li>
            <li>
              <Link href="/admin/login" className="text-cream/50 hover:text-orange">
                Espace gérant
              </Link>
            </li>
          </ul>

          <div className="mt-7 rounded-2xl bg-cream/5 p-4 text-xs text-cream/75">
            <p className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-orange" />
              <span>
                <strong className="text-cream">Midi :</strong> commande avant {site.settings.cutoffMidi} la
                veille.
                <br />
                <strong className="text-cream">Soir :</strong> commande avant {site.settings.cutoffSoir} le
                jour même.
              </span>
            </p>
            <p className="mt-2 text-cream/55">
              Heure de Casablanca · paiement à la livraison, ou à l&apos;avance pour les offres.
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-cream/10">
        <div className="container-nqi flex flex-col gap-2 py-5 text-xs text-cream/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} NQI Meal Prep — Casablanca. Tous droits réservés.</p>
          <p>
            À partir de {formatDh(site.settings.basePriceCents)} · Paiement à la livraison ou à
            l&apos;avance (offres)
          </p>
        </div>
      </div>
    </footer>
  );
}
