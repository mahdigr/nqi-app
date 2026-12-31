"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import type { PublicSite } from "@/lib/public-site";

const NAV = [
  { href: "/#comment", label: "Comment ça marche" },
  { href: "/#offres", label: "Offres" },
  { href: "/#livraison", label: "Livraison" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader({ site }: { site: PublicSite }) {
  const { hydrated, totals, openDrawer } = useCart();
  const cta = site.content["hero.cta"]?.valueFr || "Composer mon plat";

  return (
    <header className="sticky top-0 z-40 border-b border-forest/10 bg-cream/90 backdrop-blur-md">
      <div className="container-nqi flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5" aria-label="NQI Meal Prep — Accueil">
          <Image
            src="/brand/logo-nqi-128.png"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 rounded-full"
            priority
          />
          <span className="leading-none">
            <span className="block text-[1.4rem] font-black tracking-tight text-forest">NQI</span>
            <span className="block text-[0.55rem] font-bold tracking-[0.24em] text-olive">
              MEAL PREP
            </span>
          </span>
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-6 md:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-semibold text-forest/75 transition-colors hover:text-orange-600"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a href="/#configurateur" className="btn-primary hidden px-5 py-2.5 text-sm lg:inline-flex">
            {cta}
          </a>
          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Ouvrir le panier${hydrated && totals.mealCount > 0 ? ` (${totals.mealCount} repas)` : ""}`}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-full bg-forest text-cream transition-colors hover:bg-forest-700"
          >
            <ShoppingBag className="h-5 w-5" />
            {hydrated && totals.mealCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange px-1 text-[0.7rem] font-extrabold text-forest">
                {totals.mealCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
