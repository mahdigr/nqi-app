import type { ReactNode } from "react";
import { getPublicSite } from "@/server/catalog";
import { CartProvider } from "@/components/cart/CartProvider";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { StickyCartBar } from "@/components/cart/StickyCartBar";

// Le contenu (prix, carte, textes) est modifiable dans l'admin : rendu à chaque requête.
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const site = await getPublicSite();

  return (
    <CartProvider catalog={site.catalog}>
      <SiteHeader site={site} />
      <main className="flex-1">{children}</main>
      <SiteFooter site={site} />
      <CartDrawer site={site} />
      <StickyCartBar />
    </CartProvider>
  );
}
