import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/** Bloc repliable « Ajouter … » contenant un formulaire de création. */
export function AddPanel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="mt-4 rounded-2xl border border-dashed border-forest/25 bg-cream/50">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3.5 text-sm font-extrabold text-forest [&::-webkit-details-marker]:hidden">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange text-forest">
          <Plus className="h-4 w-4" />
        </span>
        {label}
      </summary>
      <div className="border-t border-forest/10 px-4 py-4">{children}</div>
    </details>
  );
}

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-black tracking-tight text-forest sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-forest/60">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function AdminSection({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("card-nqi p-5 sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-lg font-extrabold tracking-tight text-forest">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-forest/60">{description}</p>}
          </div>
          {action && <div className="flex flex-wrap gap-2">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  href,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
  tone?: "default" | "orange" | "olive";
}) {
  const inner = (
    <>
      <p className="text-xs font-bold uppercase tracking-wider text-forest/45">{label}</p>
      <p
        className={cn(
          "mt-1.5 text-2xl font-black tracking-tight sm:text-3xl",
          tone === "orange" ? "text-orange-600" : "text-forest",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-forest/55">{hint}</p>}
    </>
  );
  const cls = cn(
    "block rounded-2xl border p-4 sm:p-5",
    tone === "orange"
      ? "border-orange/40 bg-orange-100/60"
      : tone === "olive"
        ? "border-olive/25 bg-olive-50"
        : "border-forest/10 bg-white",
    href && "transition hover:border-forest/30 hover:shadow-card",
  );
  return href ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Petit rappel affiché en haut d'une section de l'admin. */
export function AdminHint({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  return (
    <p
      className={cn(
        "rounded-xl px-3.5 py-2.5 text-xs leading-relaxed",
        tone === "warn" ? "bg-amber-50 text-amber-900" : "bg-cream text-forest/70",
      )}
    >
      {children}
    </p>
  );
}

/** Ligne d'un tableau admin. */
export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}
