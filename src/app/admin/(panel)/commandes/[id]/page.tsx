import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  RotateCcw,
  Truck,
  XCircle,
} from "lucide-react";
import { getAdminOrder } from "@/server/orders";
import { cancelOrderAction, retryWhatsAppAction, updateOrderStatus } from "@/app/actions/admin-orders";
import { dateToIso, formatDateFr } from "@/lib/cutoffs";
import { formatDh } from "@/lib/money";
import { displayPhone, toMoroccanE164Digits } from "@/lib/phone";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_ORDER,
  SLOT_LABELS,
  WHATSAPP_ROLE_LABELS,
  WHATSAPP_STATUS_LABELS,
  formatOrderNumber,
} from "@/lib/labels";
import { StatusBadge } from "@/components/StatusBadge";
import { paymentModeFor } from "@/lib/payment";
import { AdminForm } from "@/components/admin/AdminForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { AdminHint, AdminPageHeader, AdminSection } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Détail de la commande" };

const dateTimeFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Casablanca",
});

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getAdminOrder(id);
  if (!order) notFound();

  const meals = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const waDigits = toMoroccanE164Digits(order.customerPhone);
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Bonjour ${order.customerName.split(" ")[0]}, ici NQI Meal Prep au sujet de votre commande #${formatOrderNumber(order.orderNumber)}.`,
      )}`
    : null;
  const nextStatuses = ORDER_STATUS_ORDER.filter((s) => s !== order.status);
  const isCancelled = order.status === "ANNULEE";
  const isAdvance = paymentModeFor(Boolean(order.offerId || order.offerTitle)) === "AVANCE";

  return (
    <>
      <Link
        href="/admin/commandes"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest/60 hover:text-forest"
      >
        <ArrowLeft className="h-4 w-4" /> Toutes les commandes
      </Link>

      <AdminPageHeader
        title={`Commande #${formatOrderNumber(order.orderNumber)}`}
        description={`Reçue le ${dateTimeFmt.format(order.createdAt)} · ${
          order.channel === "MANUEL" ? "saisie manuellement par l'équipe" : "passée sur le site"
        } · ${meals} repas`}
        action={<StatusBadge status={order.status} className="px-3.5 py-1 text-sm" />}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Colonne principale */}
        <div className="space-y-5">
          <AdminSection title="Plats commandés">
            <ul className="divide-y divide-forest/10 rounded-2xl border border-forest/10 bg-white">
              {order.items.map((item) => {
                const vegetables = stringList(item.vegetables);
                return (
                <li key={item.id} className="px-4 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-forest">
                        {item.quantity > 1 && (
                          <span className="mr-1.5 rounded-full bg-forest px-2 py-0.5 text-xs font-black text-cream">
                            ×{item.quantity}
                          </span>
                        )}
                        {item.proteinName} <span className="text-orange-600">+</span> {item.carbName}
                      </p>
                      {item.noStarch && (
                        <p className="mt-0.5 text-xs font-semibold text-olive">
                          Sans féculent · plus de légumes
                        </p>
                      )}
                      {item.supplements.length > 0 && (
                        <ul className="mt-1.5 space-y-0.5 text-xs text-forest/65">
                          {item.supplements.map((s) => (
                            <li key={s.id}>
                              {s.quantity} × {s.name} — {formatDh(s.lineTotalCents)}
                            </li>
                          ))}
                        </ul>
                      )}
                      {vegetables.length > 0 && (
                        <p className="mt-1.5 text-[0.7rem] text-forest/45">
                          Légumes : {vegetables.join(", ")}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-extrabold text-forest">
                        {formatDh(item.lineTotalCents)}
                      </p>
                      {item.quantity > 1 && (
                        <p className="text-[0.7rem] text-forest/50">
                          {formatDh(item.unitPriceCents)} / plat
                        </p>
                      )}
                    </div>
                  </div>
                </li>
                );
              })}
            </ul>

            <div className="mt-4 rounded-2xl bg-cream px-4 py-4 text-sm">
              {order.offerTitle && order.offerPriceCents != null && (
                <>
                  <div className="flex justify-between gap-3">
                    <span className="text-forest/70">
                      Offre « {order.offerTitle} » ({meals} repas)
                    </span>
                    <span className="font-bold text-forest">{formatDh(order.offerPriceCents)}</span>
                  </div>
                  {order.subtotalCents - order.offerPriceCents > 0 && (
                    <div className="mt-1 flex justify-between gap-3">
                      <span className="text-forest/70">Suppléments</span>
                      <span className="font-bold text-forest">
                        {formatDh(order.subtotalCents - order.offerPriceCents)}
                      </span>
                    </div>
                  )}
                  {order.discountCents !== 0 && (
                    <div
                      className={cn(
                        "mt-1 flex justify-between gap-3",
                        order.discountCents > 0 ? "text-emerald-700" : "text-forest/60",
                      )}
                    >
                      <span>{order.discountCents > 0 ? "Économie offre" : "Écart offre vs carte"}</span>
                      <span className="font-bold">
                        {order.discountCents > 0 ? "−" : "+"}
                        {formatDh(Math.abs(order.discountCents))}
                      </span>
                    </div>
                  )}
                </>
              )}
              {!order.offerTitle && (
                <div className="flex justify-between gap-3">
                  <span className="text-forest/70">Sous-total</span>
                  <span className="font-bold text-forest">{formatDh(order.subtotalCents)}</span>
                </div>
              )}
              <div className="mt-1 flex justify-between gap-3">
                <span className="text-forest/70">
                  Livraison · {order.zoneName}
                  {order.deliveryFeeCents === 0 && " (offerte)"}
                </span>
                <span className="font-bold text-forest">
                  {order.deliveryFeeCents === 0 ? "Offerte" : formatDh(order.deliveryFeeCents)}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-forest/10 pt-3">
                <span className="font-extrabold text-forest">
                  {isAdvance ? "Total à payer à l'avance" : "Total à encaisser"}
                </span>
                <span className="text-xl font-black text-forest">{formatDh(order.totalCents)}</span>
              </div>
              <p className="mt-1 text-xs text-forest/55">
                {isCancelled
                  ? "Commande annulée : aucun montant à encaisser."
                  : isAdvance
                    ? "Paiement à l'avance (offre) : à régler avant la préparation."
                    : "Paiement à la livraison (espèces)."}
              </p>
            </div>
            <p className="mt-3 text-[0.7rem] leading-relaxed text-forest/45">
              Noms, prix et légumes sont figés dans la commande : modifier ou supprimer un élément de
              la carte n&apos;altère jamais les commandes passées.
            </p>
          </AdminSection>

          <div className="grid gap-5 md:grid-cols-2">
            <AdminSection title="Client">
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-forest/45">Nom</dt>
                  <dd className="mt-0.5 font-extrabold text-forest">{order.customerName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-forest/45">
                    Téléphone
                  </dt>
                  <dd className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-forest">{displayPhone(order.customerPhone)}</span>
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-olive-50 px-2.5 py-1 text-xs font-bold text-forest-700 hover:bg-olive-200"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Écrire au client
                      </a>
                    )}
                  </dd>
                </div>
                {order.note && (
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-forest/45">Note</dt>
                    <dd className="mt-1 rounded-xl bg-amber-50 px-3 py-2 text-forest/80">
                      {order.note}
                    </dd>
                  </div>
                )}
              </dl>
            </AdminSection>

            <AdminSection title="Livraison">
              <dl className="space-y-3 text-sm">
                <div className="flex items-start gap-2">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-olive" />
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-forest/45">
                      Date et créneau
                    </dt>
                    <dd className="mt-0.5 font-extrabold capitalize text-forest">
                      {formatDateFr(dateToIso(order.deliveryDate))} · {SLOT_LABELS[order.slot]}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-olive" />
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-forest/45">
                      Adresse
                    </dt>
                    <dd className="mt-0.5 whitespace-pre-line text-forest/80">
                      {order.addressLine}
                      <br />
                      <span className="font-bold text-forest">{order.zoneName}</span>
                    </dd>
                  </div>
                </div>
              </dl>
            </AdminSection>
          </div>

          <AdminSection title="Historique">
            <ol className="space-y-3">
              {order.statusHistory.map((h) => (
                <li key={h.id} className="flex items-start gap-3 text-sm">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-orange" />
                  <div>
                    <p className="font-bold text-forest">
                      {ORDER_STATUS_LABELS[h.status]}
                      <span className="ml-2 text-xs font-normal text-forest/50">
                        {dateTimeFmt.format(h.createdAt)}
                        {h.changedByName ? ` · ${h.changedByName}` : ""}
                      </span>
                    </p>
                    {h.note && <p className="text-xs text-forest/60">{h.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </AdminSection>
        </div>

        {/* Colonne latérale */}
        <div className="space-y-5">
          <AdminSection title="Faire avancer la commande">
            {isCancelled ? (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
                Cette commande est annulée. Elle reste visible dans l&apos;historique.
              </p>
            ) : (
              <>
                <AdminForm action={updateOrderStatus} submitLabel="Mettre à jour le statut">
                  <input type="hidden" name="orderId" value={order.id} />
                  <label className="field-label" htmlFor="status">
                    Nouveau statut
                  </label>
                  <select
                    id="status"
                    name="status"
                    required
                    defaultValue={nextStatuses[0]}
                    className="field-input"
                  >
                    {nextStatuses.map((s) => (
                      <option key={s} value={s}>
                        {ORDER_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                  <label className="field-label mt-3" htmlFor="status-note">
                    Note (optionnel)
                  </label>
                  <input
                    id="status-note"
                    name="note"
                    maxLength={300}
                    className="field-input"
                    placeholder="Ex. appelé, confirmé par WhatsApp…"
                  />
                </AdminForm>

                <div className="mt-4 border-t border-forest/10 pt-4">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-forest/45">
                    Annuler la commande
                  </p>
                  <ActionButton
                    action={cancelOrderAction}
                    hidden={{ orderId: order.id }}
                    variant="danger"
                    confirmText={`Annuler définitivement la commande #${formatOrderNumber(order.orderNumber)} ?`}
                  >
                    <XCircle className="h-3.5 w-3.5" /> Annuler la commande
                  </ActionButton>
                </div>
              </>
            )}
          </AdminSection>

          <AdminSection title="Notifications WhatsApp">
            {order.whatsappMessages.length === 0 ? (
              <AdminHint>Aucun message enregistré pour cette commande.</AdminHint>
            ) : (
              <ul className="space-y-3">
                {order.whatsappMessages.map((m) => {
                  const ok = m.status === "ENVOYE";
                  const canRetry = !ok;
                  const variables = stringList(m.variables);
                  return (
                    <li
                      key={m.id}
                      className={cn(
                        "rounded-2xl border p-3.5 text-sm",
                        ok
                          ? "border-emerald-200 bg-emerald-50"
                          : m.status === "ECHEC"
                            ? "border-red-200 bg-red-50"
                            : "border-amber-200 bg-amber-50",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-extrabold text-forest">
                            {WHATSAPP_ROLE_LABELS[m.role]}
                            <span className="ml-1.5 text-xs font-semibold text-forest/55">
                              {m.recipientPhone ? displayPhone(m.recipientPhone) : "numéro manquant"}
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-forest/60">
                            Modèle : <code className="font-mono">{m.templateName || "—"}</code> (
                            {m.language}) · {WHATSAPP_STATUS_LABELS[m.status]}
                            {m.attempts > 0 && ` · ${m.attempts} tentative${m.attempts > 1 ? "s" : ""}`}
                          </p>
                          {m.errorMessage && (
                            <p className="mt-1 text-xs font-semibold text-red-800">{m.errorMessage}</p>
                          )}
                          {m.lastAttemptAt && (
                            <p className="mt-0.5 flex items-center gap-1 text-[0.7rem] text-forest/45">
                              <Clock className="h-3 w-3" /> Dernière tentative :{" "}
                              {dateTimeFmt.format(m.lastAttemptAt)}
                            </p>
                          )}
                        </div>
                        {ok && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                      </div>

                      {variables.length > 0 && (
                        <details className="mt-2 text-xs text-forest/60">
                          <summary className="cursor-pointer font-bold text-forest/70">
                            Variables envoyées ({variables.length})
                          </summary>
                          <ol className="mt-1.5 list-decimal space-y-0.5 pl-4">
                            {variables.map((v, i) => (
                              <li key={i} className="break-words">
                                {v}
                              </li>
                            ))}
                          </ol>
                        </details>
                      )}

                      {canRetry && (
                        <div className="mt-2.5">
                          <ActionButton
                            action={retryWhatsAppAction}
                            hidden={{ messageId: m.id }}
                            variant="primary"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Relancer l&apos;envoi
                          </ActionButton>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-3 text-[0.7rem] leading-relaxed text-forest/45">
              Les messages sont envoyés automatiquement après l&apos;enregistrement de la commande. En
              cas d&apos;échec ou de clés API absentes, la commande reste intacte et tu peux relancer
              l&apos;envoi ici.
            </p>
          </AdminSection>
        </div>
      </div>
    </>
  );
}
