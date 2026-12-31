import { getPublicSite } from "@/server/catalog";
import { c } from "@/lib/public-site";
import { Configurator } from "@/components/site/Configurator";
import { OpenCartButton } from "@/components/cart/OpenCartButton";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Composer mon plat",
  description:
    "Compose ton plat NQI : protéine, accompagnement ou sans féculent, légumes inclus et suppléments. Prix en direct à Casablanca. Paiement à la livraison pour les plats à l'unité, à l'avance pour les offres.",
  alternates: { canonical: "/commander" },
};

export default async function CommanderPage() {
  const site = await getPublicSite();

  return (
    <div className="bg-cream-50 pb-16 sm:pb-20">
      <div className="container-nqi pt-8 sm:pt-12">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow text-orange-600">Configurateur</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-forest sm:text-4xl">
              {c(site, "config.title", "Compose ton plat")}
            </h1>
            <p className="mt-3 text-base text-forest/65">
              {c(
                site,
                "config.subtitle",
                "Une protéine, un accompagnement (ou sans féculent), des légumes inclus, jusqu'à 4 suppléments. Le prix se met à jour en direct.",
              )}
            </p>
          </div>
          <OpenCartButton className="shrink-0" />
        </div>

        <div id="configurateur" className="mt-8 scroll-mt-24">
          <Configurator site={site} />
        </div>

        <div className="mt-8 rounded-2xl border border-forest/10 bg-white px-5 py-4 text-sm text-forest/65">
          <strong className="text-forest">Bon à savoir :</strong> tu peux ajouter plusieurs plats au
          panier, puis choisir ta zone, la date et le créneau (midi ou soir) au moment de commander.
          Livraison midi : commande avant {site.settings.cutoffMidi} la veille · livraison soir :
          commande avant {site.settings.cutoffSoir} le jour même (heure de Casablanca). Paiement à la
          livraison pour les plats à l&apos;unité, à l&apos;avance pour les offres.
        </div>
      </div>
    </div>
  );
}
