import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Plus,
  Utensils,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { isWhatsAppEnvConfigured } from "@/lib/whatsapp";
import { formatDh } from "@/lib/money";
import { dateToIso, formatDateFr, isoToDate, todayCasablanca } from "@/lib/cutoffs";
import { ORDER_STATUS_LABELS, SLOT_LABELS, formatOrderNumber } from "@/lib/labels";
import { StatusBadge } from "@/components/StatusBadge";
import { AdminPageHeader, AdminSection, StatCard, TableWrap } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Tableau de bord" };

export default async function AdminDashboardPage() {
  const todayIso = todayCasablanca();
  const todayDate = isoToDate(todayIso);
  const waConfigured = isWhatsAppEnvConfigured();

  const [newCount, toDeliverToday, deliveredCount, deliveredSum, recent, waIssues] =
    await Promise.all([
      prisma.order.count({ where: { status: "NOUVELLE" } }),
      prisma.order.count({
        where: { deliveryDate: todayDate, status: { notIn: ["ANNULEE", "LIVREE"] } },
      }),
      prisma.order.count({ where: { status: "LIVREE" } }),
      prisma.order.aggregate({ where: { status: "LIVREE" }, _sum: { totalCents: true } }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        include: { items: { select: { quantity: true } } },
      }),
      prisma.whatsAppMessage.count({ where: { status: { in: ["ECHEC", "NON_CONFIGURE"] } } }),
    ]);

  return (
    <>
      <AdminPageHeader
        title="Tableau de bord"
        description={`Aujourd'hui : ${formatDateFr(todayIso)}. Retrouve ici l'activité du jour et les raccourcis utiles.`}
        action={
          <>
            <Link href="/admin/commandes/nouvelle" className="btn-primary px-5 py-2.5 text-sm">
              <Plus className="h-4 w-4" /> Nouvelle commande
            </Link>
            <Link href="/admin/commandes" className="btn-ghost">
              <ClipboardList className="h-3.5 w-3.5" /> Toutes les commandes
            </Link>
          </>
        }
      />

      {newCount > 0 && (
        <Link
          href="/admin/commandes?status=NOUVELLE"
          className="mb-5 flex items-center justify-between gap-3 rounded-2xl bg-orange px-4 py-3.5 text-forest transition hover:bg-orange-600 hover:text-white"
        >
          <span className="flex items-center gap-2.5 text-sm font-extrabold sm:text-base">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            {newCount === 1
              ? "1 nouvelle commande attend d'être confirmée."
              : `${newCount} nouvelles commandes attendent d'être confirmées.`}
          </span>
          <span className="inline-flex items-center gap-1 text-sm font-extrabold">
            Voir <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="À confirmer"
          value={newCount}
          hint="Commandes au statut « Nouvelle »"
          tone={newCount > 0 ? "orange" : "default"}
          href="/admin/commandes?status=NOUVELLE"
        />
        <StatCard
          label="À livrer aujourd'hui"
          value={toDeliverToday}
          hint={formatDateFr(todayIso, true)}
          href="/admin/commandes"
        />
        <StatCard label="Commandes livrées" value={deliveredCount} hint="Depuis le lancement" />
        <StatCard
          label="Encaissé sur livrées"
          value={formatDh(deliveredSum._sum.totalCents ?? 0)}
          hint="Total des commandes livrées"
          tone="olive"
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <AdminSection
          title="Dernières commandes"
          action={
            <Link href="/admin/commandes" className="btn-ghost">
              Tout voir <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {recent.length === 0 ? (
            <div className="rounded-2xl bg-cream px-5 py-8 text-center">
              <p className="font-bold text-forest">Aucune commande pour le moment.</p>
              <p className="mt-1 text-sm text-forest/60">
                Dès qu&apos;un client valide son panier, la commande apparaît ici.
              </p>
            </div>
          ) : (
            <TableWrap>
              <thead>
                <tr className="border-b border-forest/10 text-xs uppercase tracking-wider text-forest/45">
                  <th className="pb-2 pr-3 font-bold">N°</th>
                  <th className="pb-2 pr-3 font-bold">Client</th>
                  <th className="pb-2 pr-3 font-bold">Livraison</th>
                  <th className="pb-2 pr-3 font-bold">Repas</th>
                  <th className="pb-2 pr-3 font-bold">Total</th>
                  <th className="pb-2 font-bold">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {recent.map((o) => (
                  <tr key={o.id} className="align-middle">
                    <td className="py-3 pr-3">
                      <Link
                        href={`/admin/commandes/${o.id}`}
                        className="font-extrabold text-forest underline-offset-2 hover:text-orange-600 hover:underline"
                      >
                        #{formatOrderNumber(o.orderNumber)}
                      </Link>
                    </td>
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-forest">{o.customerName}</p>
                      <p className="text-xs text-forest/50">{o.customerPhone}</p>
                    </td>
                    <td className="py-3 pr-3 text-xs text-forest/70">
                      <span className="capitalize">{formatDateFr(dateToIso(o.deliveryDate), true)}</span>
                      <br />
                      <span className="font-semibold">{SLOT_LABELS[o.slot]}</span>
                    </td>
                    <td className="py-3 pr-3 font-semibold text-forest/80">
                      {o.items.reduce((sum, i) => sum + i.quantity, 0)}
                    </td>
                    <td className="py-3 pr-3 font-extrabold text-forest">{formatDh(o.totalCents)}</td>
                    <td className="py-3">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </AdminSection>

        <div className="space-y-5">
          <AdminSection title="État des notifications WhatsApp">
            {waConfigured ? (
              <p className="flex items-start gap-2.5 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Clés API présentes.</strong> Les nouvelles commandes envoient les 3 messages
                  (cuisine, livreur, gérant) via les modèles approuvés.
                </span>
              </p>
            ) : (
              <p className="flex items-start gap-2.5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Mode « non configuré ».</strong> Les commandes sont bien enregistrées. Les
                  messages WhatsApp sont mis en attente et pourront être relancés depuis chaque
                  commande dès que les clés API seront renseignées.
                </span>
              </p>
            )}
            {waIssues > 0 && (
              <p className="mt-3 text-xs text-forest/60">
                {waIssues} message{waIssues > 1 ? "s" : ""} en attente, non configuré
                {waIssues > 1 ? "s" : ""} ou en échec — à relancer depuis la fiche de la commande.
              </p>
            )}
            <Link href="/admin/whatsapp" className="btn-ghost mt-4">
              Configurer WhatsApp <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </AdminSection>

          <AdminSection title="Raccourcis">
            <ul className="space-y-2 text-sm">
              {[
                { href: "/admin/carte", label: "Modifier la carte (protéines, accompagnements, suppléments)" },
                { href: "/admin/offres", label: "Gérer les offres et leurs prix" },
                { href: "/admin/livraison", label: "Zones, frais et horaires de commande" },
                { href: "/admin/contenu", label: "Textes de la page d'accueil, photos et FAQ" },
                { href: "/admin/reglages", label: "Prix de base, commandes ouvertes/fermées, contacts" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="flex items-center justify-between gap-3 rounded-xl bg-cream px-3.5 py-2.5 font-semibold text-forest/80 transition hover:bg-olive-50 hover:text-forest"
                  >
                    <span>{l.label}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-forest/40" />
                  </Link>
                </li>
              ))}
            </ul>
          </AdminSection>
        </div>
      </div>

      <p className="mt-6 flex items-center gap-1.5 text-xs text-forest/45">
        <Utensils className="h-3.5 w-3.5" />
        {ORDER_STATUS_LABELS.NOUVELLE} → Confirmée → En préparation → Prête → En livraison → Livrée.
      </p>
    </>
  );
}
