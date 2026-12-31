import type { OrderStatus } from "@/generated/prisma/client";
import { ORDER_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

const CLASSES: Record<OrderStatus, string> = {
  NOUVELLE: "bg-orange-100 text-forest border-orange/40",
  CONFIRMEE: "bg-sky-50 text-sky-800 border-sky-200",
  EN_PREPARATION: "bg-amber-50 text-amber-800 border-amber-200",
  PRETE: "bg-olive-50 text-forest-700 border-olive/30",
  EN_LIVRAISON: "bg-indigo-50 text-indigo-800 border-indigo-200",
  LIVREE: "bg-emerald-50 text-emerald-800 border-emerald-200",
  ANNULEE: "bg-red-50 text-red-800 border-red-200",
};

export function StatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold",
        CLASSES[status],
        className,
      )}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
