import type { ReactNode } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { requireAdmin } from "@/server/auth";
import { prisma } from "@/lib/db";
import { logoutAction } from "@/app/actions/auth";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = {
  title: { default: "Espace gérant", template: "%s | Admin NQI" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  const newOrders = await prisma.order.count({ where: { status: "NOUVELLE" } }).catch(() => 0);

  return (
    <div className="min-h-screen bg-cream-50 lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      {/* Barre latérale (ordinateur) */}
      <aside className="hidden border-r border-forest/10 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="border-b border-forest/10 px-5 py-5">
          <Link href="/admin" className="flex items-center gap-2.5">
            <Image
              src="/brand/logo-nqi-128.png"
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 rounded-full"
            />
            <span className="leading-none">
              <span className="block text-lg font-black tracking-tight text-forest">NQI</span>
              <span className="block text-[0.55rem] font-bold tracking-[0.22em] text-olive">
                ESPACE GÉRANT
              </span>
            </span>
          </Link>
        </div>

        <AdminNav newOrders={newOrders} />

        <div className="space-y-2 border-t border-forest/10 px-4 py-4">
          <p className="px-1 text-xs text-forest/50">
            Connecté(e) en tant que
            <br />
            <span className="font-semibold text-forest/80">{user.email || user.name}</span>
          </p>
          <Link href="/" target="_blank" className="btn-ghost w-full justify-start">
            <ExternalLink className="h-3.5 w-3.5" /> Voir le site
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="btn-ghost w-full justify-start text-red-700">
              <LogOut className="h-3.5 w-3.5" /> Se déconnecter
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        {/* En-tête mobile */}
        <header className="sticky top-0 z-30 border-b border-forest/10 bg-white lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-3 sm:px-6">
            <Link href="/admin" className="flex items-center gap-2">
              <Image
                src="/brand/logo-nqi-128.png"
                alt=""
                width={32}
                height={32}
                className="h-8 w-8 rounded-full"
              />
              <span className="text-base font-black tracking-tight text-forest">
                NQI <span className="text-xs font-bold tracking-[0.18em] text-olive">ADMIN</span>
              </span>
            </Link>
            <div className="flex items-center gap-1.5">
              <Link
                href="/"
                target="_blank"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-forest/15 text-forest"
                aria-label="Voir le site"
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-forest/15 text-red-700"
                  aria-label="Se déconnecter"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
          <AdminNav mobile newOrders={newOrders} />
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
