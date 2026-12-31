import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, MapPin, MessageCircle, Phone, Truck } from "lucide-react";
import { getOrderByToken } from "@/server/orders";
import { formatDateFr, dateToIso } from "@/lib/cutoffs";
import { formatDh } from "@/lib/money";
import { toMoroccanE164Digits, displayPhone } from "@/lib/phone";
import { ORDER_STATUS_LABELS, SLOT_LABELS, formatOrderNumber } from "@/lib/labels";
import { paymentModeFor } from "@/lib/payment";
import { StatusBadge } from "@/components/StatusBadge";
import { getPublicSite } from "@/server/catalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ma commande",
  robots: { index: false, follow: false },
};

const dateTimeFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Casablanca",
});

export default async function OrderPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const order = await getOrderByToken(token);
  if (!order) notFound();

  const site = await getPublicSite();
  const waPublic = site.settings.whatsappPublic
    ? toMoroccanE164Digits(site.settings.whatsappPublic)
    : null;
  const orderNo = formatOrderNumber(order.orderNumber);
  const waHref = waPublic
    ? `https://wa.me/${waPublic}?text=${encodeURIComponent(`Bonjour NQI, j'ai une question sur ma commande #${orderNo}.`)}`
    : null;

  const isCancelled = order.status === "ANNULEE";
  const paymentMode = paymentModeFor(Boolean(order.offerId || order.offerTitle));
  const isAdvance = paymentMode === "AVANCE";

  return (
    <div className="bg-cream-50 pb-16 pt-8 sm:pb-20 sm:pt-12">
      <div className="container-nqi max-w-3xl">
        {/* En-tête */}
        <div className="card-nqi overflow-hidden">
          <div className="bg-forest px-6 py-7 text-cream sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full bg-cream/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-cream/80">
                  {isCancelled ? <Clock className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5 text-orange" />}
                  {isCancelled ? "Commande annulée" : "Commande enregistrée"}
                </p>
                <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
                  Merci {order.customerName.split(" ")[0]} !
                </h1>
                <p className="mt-1.5 text-sm text-cream/75">
                  Commande <strong className="text-cream">#{orderNo}</strong> ·{" "}
                  {isCancelled
                    ? "Cette commande a été annulée. Contacte-nous pour toute question."
                    : isAdvance
                      ? "Nous te contactons sur WhatsApp pour confirmer et régler à l'avance."
                      : "Nous te contactons sur WhatsApp pour confirmer. Paiement à la livraison."}
                </p>
              </div>
              <StatusBadge status={order.status} className="bg-cream text-forest" />
            </div>
          </div>

          <div className="space-y-6 px-6 py-6 sm:px-8 sm:py-8">
            {/* Livraison */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-cream px-4 py-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-forest/50">
                  <Truck className="h-4 w-4 text-olive" /> Livraison
                </p>
                <p className="mt-2 text-base font-extrabold capitalize text-forest">
                  {formatDateFr(dateToIso(order.deliveryDate))} · {SLOT_LABELS[order.slot]}
                </p>
                <p className="mt-1 flex items-start gap-1.5 text-sm text-forest/70">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-olive" />
                  <span>
                    {order.addressLine}
                    <br />
                    <span className="font-semibold">{order.zoneName}</span>
                  </span>
                </p>
              </div>
              <div className="rounded-2xl bg-cream px-4 py-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-forest/50">
                  <Phone className="h-4 w-4 text-olive" /> Contact
                </p>
                <p className="mt-2 text-base font-extrabold text-forest">{order.customerName}</p>
                <p className="mt-1 text-sm text-forest/70">{displayPhone(order.customerPhone)}</p>
                {order.note && (
                  <p className="mt-2 rounded-xl bg-white px-3 py-2 text-xs text-forest/70">
                    <strong>Note :</strong> {order.note}
                  </p>
                )}
              </div>
            </div>

            {/* Plats */}
            <div>
              <h2 className="text-base font-extrabold text-forest">Tes plats</h2>
              <ul className="mt-3 divide-y divide-forest/10 rounded-2xl border border-forest/10 bg-white">
                {order.items.map((item) => (
                  <li key={item.id} className="px-4 py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-forest">
                          {item.quantity > 1 && (
                            <span className="mr-1.5 rounded-full bg-forest px-2 py-0.5 text-xs font-black text-cream">
                              ×{item.quantity}
                            </span>
                          )}
                          {item.proteinName} <span className="text-orange-600">+</span>{" "}
                          {item.carbName}
                        </p>
                        {item.noStarch && (
                          <p className="mt-0.5 text-xs font-semibold text-olive">
                            Sans féculent · plus de légumes
                          </p>
                        )}
                        {item.supplements.length > 0 && (
                          <p className="mt-1 text-xs text-forest/65">
                            {item.supplements
                              .map((s) => `${s.quantity} × ${s.name}`)
                              .join(" · ")}
                          </p>
                        )}
                      </div>
                      <p className="shrink-0 text-sm font-extrabold text-forest">
                        {formatDh(item.lineTotalCents)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Totaux */}
            <div className="rounded-2xl bg-cream px-4 py-4 text-sm">
              {order.offerTitle && order.offerPriceCents != null && (
                <div className="flex justify-between gap-3">
                  <span className="text-forest/70">
                    Offre « {order.offerTitle} »
                  </span>
                  <span className="font-bold text-forest">{formatDh(order.offerPriceCents)}</span>
                </div>
              )}
              {order.offerTitle && order.subtotalCents - (order.offerPriceCents ?? 0) > 0 && (
                <div className="mt-1 flex justify-between gap-3">
                  <span className="text-forest/70">Suppléments</span>
                  <span className="font-bold text-forest">
                    {formatDh(order.subtotalCents - (order.offerPriceCents ?? 0))}
                  </span>
                </div>
              )}
              {!order.offerTitle && (
                <div className="flex justify-between gap-3">
                  <span className="text-forest/70">Sous-total</span>
                  <span className="font-bold text-forest">{formatDh(order.subtotalCents)}</span>
                </div>
              )}
              <div className="mt-1 flex justify-between gap-3">
                <span className="text-forest/70">Livraison ({order.zoneName})</span>
                <span className="font-bold text-forest">
                  {order.deliveryFeeCents === 0 ? "Offerte" : formatDh(order.deliveryFeeCents)}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-forest/10 pt-3">
                <span className="font-extrabold text-forest">
                  {isAdvance ? "Total à payer à l'avance" : "Total à payer à la livraison"}
                </span>
                <span className="text-2xl font-black text-forest">{formatDh(order.totalCents)}</span>
              </div>
            </div>

            {/* Suivi */}
            <div>
              <h2 className="text-base font-extrabold text-forest">Suivi de la commande</h2>
              <ol className="mt-3 space-y-2.5">
                {order.statusHistory.map((h) => (
                  <li key={h.id} className="flex items-start gap-3 text-sm">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-orange" />
                    <div>
                      <p className="font-bold text-forest">
                        {ORDER_STATUS_LABELS[h.status]}
                        <span className="ml-2 text-xs font-normal text-forest/50">
                          {dateTimeFmt.format(h.createdAt)}
                        </span>
                      </p>
                      {h.note && <p className="text-xs text-forest/60">{h.note}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex flex-col gap-3 border-t border-forest/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-2 sm:flex-row">
                {waHref && (
                  <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn-dark">
                    <MessageCircle className="h-4 w-4" /> Une question ? WhatsApp
                  </a>
                )}
                <Link href="/commander" className="btn-ghost px-5 py-2.5">
                  Commander à nouveau
                </Link>
              </div>
              <p className="text-xs text-forest/50">
                Conserve ce lien pour suivre ta commande.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
