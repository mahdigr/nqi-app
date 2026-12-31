import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPublicSite } from "@/server/catalog";
import { ManualOrderForm } from "@/components/admin/ManualOrderForm";
import { AdminPageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Nouvelle commande manuelle" };

export default async function AdminNewOrderPage() {
  const site = await getPublicSite();

  return (
    <>
      <Link
        href="/admin/commandes"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest/60 hover:text-forest"
      >
        <ArrowLeft className="h-4 w-4" /> Toutes les commandes
      </Link>
      <AdminPageHeader
        title="Nouvelle commande manuelle"
        description="Pour une commande prise par téléphone, WhatsApp ou au comptoir. Les prix sont calculés avec la carte actuelle et figés dans la commande, comme pour une commande passée sur le site."
      />
      <ManualOrderForm site={site} />
    </>
  );
}
