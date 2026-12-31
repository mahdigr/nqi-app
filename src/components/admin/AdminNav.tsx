"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  FileText,
  LayoutDashboard,
  MessageCircle,
  Package,
  Settings,
  Truck,
  Users,
  Utensils,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, exact: true },
  { href: "/admin/commandes", label: "Commandes", icon: ClipboardList },
  { href: "/admin/carte", label: "Carte & suppléments", icon: Utensils },
  { href: "/admin/offres", label: "Offres", icon: Package },
  { href: "/admin/livraison", label: "Livraison & horaires", icon: Truck },
  { href: "/admin/contenu", label: "Textes & FAQ", icon: FileText },
  { href: "/admin/whatsapp", label: "WhatsApp", icon: MessageCircle },
  { href: "/admin/reglages", label: "Réglages", icon: Settings },
  { href: "/admin/compte", label: "Mon compte", icon: Users },
];

export function AdminNav({ mobile = false, newOrders = 0 }: { mobile?: boolean; newOrders?: number }) {
  const pathname = usePathname();

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  if (mobile) {
    return (
      <nav aria-label="Navigation gérant" className="flex gap-1.5 overflow-x-auto px-4 pb-3 sm:px-6">
        {ITEMS.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
                active ? "bg-forest text-cream" : "bg-cream text-forest/75 hover:bg-olive-50",
              )}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
              {item.href === "/admin/commandes" && newOrders > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[0.65rem] font-extrabold",
                    active ? "bg-orange text-forest" : "bg-orange-100 text-forest",
                  )}
                >
                  {newOrders}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Navigation gérant" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
      {ITEMS.map((item) => {
        const active = isActive(item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
              active
                ? "bg-forest text-cream"
                : "text-forest/75 hover:bg-olive-50 hover:text-forest",
            )}
          >
            <item.icon className={cn("h-4 w-4", active ? "text-orange" : "text-forest/50")} />
            <span className="flex-1">{item.label}</span>
            {item.href === "/admin/commandes" && newOrders > 0 && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[0.68rem] font-extrabold",
                  active ? "bg-orange text-forest" : "bg-orange-100 text-forest",
                )}
              >
                {newOrders}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
