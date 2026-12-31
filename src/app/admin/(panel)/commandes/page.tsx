import Link from "next/link";
import type { OrderStatus } from "@/generated/prisma/client";
import { AlertTriangle, CheckCircle2, Plus, X } from "lucide-react";
import { listAdminOrders } from "@/server/orders";
import { dateToIso, formatDateFr } from "@/lib/cutoffs";
import { formatDh } from "@/lib/money";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_ORDER,
  SLOT_LABELS,
  formatOrderNumber,
} from "@/lib/labels";
import { StatusBadge } from "@/components/StatusBadge";
import { AdminPageHeader, AdminSection, TableWrap } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Commandes" };

const STATUS_VALUES = new Set<string>(ORDER_STATUS_ORDER);

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; date?: string }>;
}) {
  const sp = await searchParams;
  const status = sp.status && STATUS_VALUES.has(sp.status) ? (sp.status as OrderStatus) : null;
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : null;
  const orders = await listAdminOrders({ status, date });

  const countByStatus = orders.reduce<Record<string, number>>((acc, o) => {
    acc[o.status] = (acc[o.status] ?? 0) + 1;
    return acc;
  }, {});

  function hrefWith(next: { status?: string | null; date?: string | null }) {
    const params = new URLSearchParams();
    const s = next.status !== undefined ? next.status : status;
    const d = next.date !== undefined ? next.date : date;
    if (s) params.set("status", s);
    if (d) params.set("date", d);
    const qs = params.toString();
    return qs ? `/admin/commandes?${qs}` : "/admin/commandes";
  }

  return (
    <>
      <AdminPageHeader
        title="Commandes"
        description="Toutes les commandes passées sur le site ou saisies par l'équipe. Clique sur une commande pour la faire avancer, la modifier ou relancer WhatsApp."
        action={
          <Link href="/admin/commandes/nouvelle" className="btn-primary px-5 py-2.5 text-sm">
            <Plus className="h-4 w-4" /> Nouvelle commande manuelle
          </Link>
        }
      />

      <AdminSection className="mb-5">
        <div className="flex flex-wrap gap-2">
          <Link
            href={hrefWith({ status: null })}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-bold transition",
              !status ? "bg-forest text-cream" : "bg-cream text-forest/70 hover:bg-olive-50",
            )}
          >
            Toutes
          </Link>
          {ORDER_STATUS_ORDER.map((s) => {
            const active = status === s;
            return (
              <Link
                key={s}
                href={hrefWith({ status: s })}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-bold transition",
                  active ? "bg-forest text-cream" : "bg-cream text-forest/70 hover:bg-olive-50",
                )}
              >
                {ORDER_STATUS_LABELS[s]}
                {active && countByStatus[s] != null && (
                  <span className="ml-1.5 text-orange">{countByStatus[s]}</span>
                )}
              </Link>
            );
          })}
        </div>

        <form method="GET" className="mt-4 flex flex-wrap items-end gap-3">
          {status && <input type="hidden" name="status" value={status} />}
          <div>
            <label htmlFor="filter-date" className="field-label">
              Date de livraison
            </label>
            <input
              id="filter-date"
              type="date"
              name="date"
              defaultValue={date ?? ""}
              className="field-input w-auto"
            />
          </div>
          <button type="submit" className="btn-dark px-5 py-2.5 text-sm">
            Filtrer
          </button>
          {(date || status) && (
            <Link href="/admin/commandes" className="btn-ghost">
              <X className="h-3.5 w-3.5" /> Réinitialiser
            </Link>
          )}
        </form>
      </AdminSection>

      <AdminSection>
        {orders.length === 0 ? (
          <div className="rounded-2xl bg-cream px-5 py-10 text-center">
            <p className="font-bold text-forest">Aucune commande ne correspond à ces filtres.</p>
            <p className="mt-1 text-sm text-forest/60">
              Essaie un autre statut ou une autre date, ou réinitialise les filtres.
            </p>
          </div>
        ) : (
          <>
            <p className="mb-3 text-xs font-semibold text-forest/50">
              {orders.length} commande{orders.length > 1 ? "s" : ""}
              {status ? ` · ${ORDER_STATUS_LABELS[status]}` : ""}
              {date ? ` · livraison le ${formatDateFr(date, true)}` : ""}
            </p>
            <TableWrap>
              <thead>
                <tr className="border-b border-forest/10 text-xs uppercase tracking-wider text-forest/45">
                  <th className="pb-2 pr-3 font-bold">N°</th>
                  <th className="pb-2 pr-3 font-bold">Client</th>
                  <th className="pb-2 pr-3 font-bold">Livraison</th>
                  <th className="pb-2 pr-3 font-bold">Repas</th>
                  <th className="pb-2 pr-3 font-bold">Total</th>
                  <th className="pb-2 pr-3 font-bold">Statut</th>
                  <th className="pb-2 pr-3 font-bold">WhatsApp</th>
                  <th className="pb-2 font-bold" />
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {orders.map((o) => {
                  const meals = o.items.reduce((sum, i) => sum + i.quantity, 0);
                  const waOk = o.whatsappMessages.filter((m) => m.status === "ENVOYE").length;
                  const waBad = o.whatsappMessages.filter(
                    (m) => m.status === "ECHEC" || m.status === "NON_CONFIGURE",
                  ).length;
                  return (
                    <tr key={o.id} className="align-top">
                      <td className="py-3 pr-3">
                        <Link
                          href={`/admin/commandes/${o.id}`}
                          className="font-extrabold text-forest underline-offset-2 hover:text-orange-600 hover:underline"
                        >
                          #{formatOrderNumber(o.orderNumber)}
                        </Link>
                        <p className="mt-0.5 text-[0.68rem] font-bold uppercase tracking-wider text-forest/40">
                          {o.channel === "MANUEL" ? "Manuel" : "Site"}
                        </p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-forest">{o.customerName}</p>
                        <p className="text-xs text-forest/55">{o.customerPhone}</p>
                      </td>
                      <td className="py-3 pr-3 text-xs text-forest/70">
                        <span className="font-semibold capitalize text-forest">
                          {formatDateFr(dateToIso(o.deliveryDate), true)}
                        </span>
                        <br />
                        {SLOT_LABELS[o.slot]} · {o.zoneName}
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-forest/80">
                          {meals} repas
                          {o.offerTitle && (
                            <span className="ml-1 rounded-full bg-olive-50 px-2 py-0.5 text-[0.65rem] font-bold text-forest-700">
                              {o.offerTitle}
                            </span>
                          )}
                        </p>
                      </td>
                      <td className="py-3 pr-3 font-extrabold text-forest">{formatDh(o.totalCents)}</td>
                      <td className="py-3 pr-3">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="py-3 pr-3">
                        {o.whatsappMessages.length === 0 ? (
                          <span className="text-xs text-forest/40">—</span>
                        ) : waBad > 0 ? (
                          <span
                            className="inline-flex items-center gap-1 text-xs font-bold text-amber-800"
                            title="Messages non envoyés : ouvrir la commande pour relancer"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" /> {waBad} à relancer
                          </span>
                        ) : waOk === 3 ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Envoyés
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-forest/50">
                            {waOk}/3 envoyés
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/admin/commandes/${o.id}`}
                          className="btn-ghost whitespace-nowrap"
                        >
                          Ouvrir
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
          </>
        )}
      </AdminSection>
    </>
  );
}
