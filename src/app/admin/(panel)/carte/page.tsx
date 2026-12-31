import type { ReactNode } from "react";
import Image from "next/image";
import { Drumstick, Plus, RotateCcw, Salad, Trash2, Wheat } from "lucide-react";
import { prisma } from "@/lib/db";
import type { Carb, Protein, Supplement, Vegetable } from "@/generated/prisma/client";
import {
  archiveMenuItem,
  saveCarb,
  saveProtein,
  saveSupplement,
  saveVegetable,
} from "@/app/actions/admin-catalog";
import { centsToDhInput, formatDh } from "@/lib/money";
import { AdminForm } from "@/components/admin/AdminForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { AdminHint, AdminPageHeader, AdminSection } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Carte & suppléments" };

const byOrder = [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }];

// ---------------------------------------------------------------------------
// Petits éléments d'interface
// ---------------------------------------------------------------------------

function Badges({
  visible,
  archived,
  extra,
}: {
  visible: boolean;
  archived: boolean;
  extra?: { label: string; className: string };
}) {
  return (
    <span className="mt-1 inline-flex flex-wrap items-center gap-1.5">
      {archived ? (
        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[0.65rem] font-bold text-red-700">
          Supprimé (archivé)
        </span>
      ) : visible ? (
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[0.65rem] font-bold text-emerald-700">
          Visible sur le site
        </span>
      ) : (
        <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[0.65rem] font-bold text-forest/60">
          Masqué
        </span>
      )}
      {extra && (
        <span className={cn("rounded-full px-2 py-0.5 text-[0.65rem] font-bold", extra.className)}>
          {extra.label}
        </span>
      )}
    </span>
  );
}

function ActiveCheckbox({ defaultChecked }: { defaultChecked: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm font-semibold text-forest">
      <input
        type="checkbox"
        name="isActive"
        defaultChecked={defaultChecked}
        className="h-4 w-4 accent-forest"
      />
      Visible sur le site
    </label>
  );
}

function FormGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2">{children}</div>;
}

function PriceField({
  name = "priceDelta",
  defaultValue,
  label = "Supplément de prix (DH)",
  hint = "0 si inclus dans le prix de base. Ex. 15 pour le bœuf.",
}: {
  name?: string;
  defaultValue: string;
  label?: string;
  hint?: string;
}) {
  return (
    <div>
      <label className="field-label">
        {label}
        <input
          name={name}
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          required
          defaultValue={defaultValue}
          className="field-input font-normal"
        />
      </label>
      <p className="mt-1 text-[0.7rem] text-forest/50">{hint}</p>
    </div>
  );
}

function OrderField({ defaultValue }: { defaultValue: number }) {
  return (
    <div>
      <label className="field-label">Ordre d&apos;affichage</label>
      <input
        name="sortOrder"
        type="number"
        min="0"
        max="999"
        defaultValue={defaultValue}
        className="field-input"
      />
      <p className="mt-1 text-[0.7rem] text-forest/50">Plus petit = affiché en premier.</p>
    </div>
  );
}

function Row({
  imageUrl,
  fallbackIcon,
  title,
  subtitle,
  badges,
  actions,
  children,
}: {
  imageUrl: string | null;
  fallbackIcon: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  badges: ReactNode;
  actions: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="rounded-2xl border border-forest/10 bg-white p-3.5">
      <div className="flex flex-wrap items-start gap-3">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt=""
            width={48}
            height={48}
            unoptimized
            className="h-12 w-12 shrink-0 rounded-xl object-cover"
          />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-olive-50 text-forest/70">
            {fallbackIcon}
          </span>
        )}
        <div className="min-w-[140px] flex-1">
          <p className="text-sm font-extrabold leading-snug text-forest">{title}</p>
          {subtitle && <div className="mt-0.5 text-xs text-forest/60">{subtitle}</div>}
          {badges}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      </div>
      <details className="group mt-2">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-extrabold text-orange-600 underline-offset-2 hover:underline [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Modifier cet élément</span>
          <span className="hidden group-open:inline">Fermer</span>
        </summary>
        <div className="mt-3 border-t border-forest/10 pt-4">{children}</div>
      </details>
    </li>
  );
}

function AddPanel({ label, children }: { label: string; children: ReactNode }) {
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

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function AdminCartePage() {
  const [proteins, carbs, vegetables, supplements] = await Promise.all([
    prisma.protein.findMany({ orderBy: byOrder }),
    prisma.carb.findMany({ orderBy: byOrder }),
    prisma.vegetable.findMany({ orderBy: byOrder }),
    prisma.supplement.findMany({ orderBy: byOrder }),
  ]);

  const families = Array.from(new Set(proteins.map((p) => p.family)));
  const nextOrder = (list: { sortOrder: number }[]) =>
    list.reduce((max, x) => Math.max(max, x.sortOrder), 0) + 1;

  return (
    <>
      <AdminPageHeader
        title="Carte & suppléments"
        description="Protéines, accompagnements, légumes et suppléments proposés dans le configurateur. Les modifications sont visibles immédiatement sur le site. Les commandes déjà passées ne changent jamais."
      />

      <div className="space-y-5">
        <AdminHint>
          <strong>Masquer</strong> retire l&apos;élément du site tout en le gardant dans la liste (tu
          peux le réafficher à tout moment). <strong>Supprimer</strong> l&apos;archive : il disparaît
          du site et de la liste par défaut, mais reste restaurable ci-dessous. Dans les deux cas, les
          commandes passées conservent les noms et prix d&apos;origine.
        </AdminHint>

        {/* ---------------------------------------------------------------- */}
        {/* Protéines                                                        */}
        {/* ---------------------------------------------------------------- */}
        <AdminSection
          title={`Protéines (${proteins.length})`}
          description="Une protéine obligatoire par plat. Le supplément de prix s'ajoute au prix de base (ex. bœuf +15 DH)."
        >
          {proteins.length === 0 ? (
            <p className="rounded-2xl bg-cream px-4 py-5 text-sm text-forest/60">
              Aucune protéine. Ajoute-en au moins une pour que les clients puissent composer un plat.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {proteins.map((p) => {
                const archived = Boolean(p.archivedAt);
                return (
                  <Row
                    key={p.id}
                    imageUrl={p.imageUrl}
                    fallbackIcon={<Drumstick className="h-5 w-5" />}
                    title={
                      <>
                        {p.nameFr}{" "}
                        <span className="ml-1 rounded-full bg-olive-50 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-forest-700">
                          {p.family}
                        </span>
                      </>
                    }
                    subtitle={
                      <>
                        {p.priceDeltaCents > 0
                          ? `Supplément de prix : +${formatDh(p.priceDeltaCents)}`
                          : "Inclus dans le prix de base"}
                        {p.descriptionFr ? ` · ${p.descriptionFr}` : ""}
                      </>
                    }
                    badges={<Badges visible={p.isActive} archived={archived} />}
                    actions={
                      <ActionButton
                        action={archiveMenuItem}
                        hidden={{
                          kind: "protein",
                          id: p.id,
                          mode: archived ? "restore" : "archive",
                        }}
                        variant={archived ? "ghost" : "danger"}
                        confirmText={
                          archived
                            ? undefined
                            : `Supprimer « ${p.nameFr} » de la carte ? Les commandes passées ne changent pas.`
                        }
                      >
                        {archived ? (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                          </>
                        ) : (
                          <>
                            <Trash2 className="h-3.5 w-3.5" /> Supprimer
                          </>
                        )}
                      </ActionButton>
                    }
                  >
                    <AdminForm action={saveProtein} submitLabel="Enregistrer les modifications">
                      <input type="hidden" name="id" value={p.id} />
                      <ProteinFields protein={p} families={families} />
                    </AdminForm>
                  </Row>
                );
              })}
            </ul>
          )}

          <AddPanel label="Ajouter une protéine">
            <AdminForm action={saveProtein} submitLabel="Ajouter la protéine" resetOnSuccess>
              <ProteinFields protein={null} families={families} nextOrder={nextOrder(proteins)} />
            </AdminForm>
          </AddPanel>
        </AdminSection>

        {/* ---------------------------------------------------------------- */}
        {/* Accompagnements                                                  */}
        {/* ---------------------------------------------------------------- */}
        <AdminSection
          title={`Accompagnements / glucides (${carbs.length})`}
          description="Un accompagnement par plat (200 g de source de glucides). « Sans féculent » donne plus de légumes à la place."
        >
          {carbs.length === 0 ? (
            <p className="rounded-2xl bg-cream px-4 py-5 text-sm text-forest/60">
              Aucun accompagnement. Ajoute-en au moins un pour que les clients puissent composer un
              plat.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {carbs.map((c) => {
                const archived = Boolean(c.archivedAt);
                return (
                  <Row
                    key={c.id}
                    imageUrl={c.imageUrl}
                    fallbackIcon={<Wheat className="h-5 w-5" />}
                    title={c.nameFr}
                    subtitle={
                      <>
                        {c.priceDeltaCents > 0
                          ? `Supplément de prix : +${formatDh(c.priceDeltaCents)}`
                          : "Inclus dans le prix de base"}
                        {c.descriptionFr ? ` · ${c.descriptionFr}` : ""}
                      </>
                    }
                    badges={
                      <Badges
                        visible={c.isActive}
                        archived={archived}
                        extra={
                          c.isNoStarch
                            ? { label: "Sans féculent → plus de légumes", className: "bg-olive-50 text-forest-700" }
                            : undefined
                        }
                      />
                    }
                    actions={
                      <ActionButton
                        action={archiveMenuItem}
                        hidden={{ kind: "carb", id: c.id, mode: archived ? "restore" : "archive" }}
                        variant={archived ? "ghost" : "danger"}
                        confirmText={
                          archived
                            ? undefined
                            : `Supprimer « ${c.nameFr} » de la carte ? Les commandes passées ne changent pas.`
                        }
                      >
                        {archived ? (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                          </>
                        ) : (
                          <>
                            <Trash2 className="h-3.5 w-3.5" /> Supprimer
                          </>
                        )}
                      </ActionButton>
                    }
                  >
                    <AdminForm action={saveCarb} submitLabel="Enregistrer les modifications">
                      <input type="hidden" name="id" value={c.id} />
                      <CarbFields carb={c} />
                    </AdminForm>
                  </Row>
                );
              })}
            </ul>
          )}

          <AddPanel label="Ajouter un accompagnement">
            <AdminForm action={saveCarb} submitLabel="Ajouter l'accompagnement" resetOnSuccess>
              <CarbFields carb={null} nextOrder={nextOrder(carbs)} />
            </AdminForm>
          </AddPanel>
        </AdminSection>

        {/* ---------------------------------------------------------------- */}
        {/* Légumes                                                          */}
        {/* ---------------------------------------------------------------- */}
        <AdminSection
          title={`Légumes (${vegetables.length})`}
          description="Légumes sautés inclus dans chaque plat, affichés sur le site et figés dans chaque commande."
        >
          {vegetables.length === 0 ? (
            <p className="rounded-2xl bg-cream px-4 py-5 text-sm text-forest/60">
              Aucun légume renseigné. Le site affichera « Légumes de saison ».
            </p>
          ) : (
            <ul className="space-y-2.5">
              {vegetables.map((v) => {
                const archived = Boolean(v.archivedAt);
                return (
                  <Row
                    key={v.id}
                    imageUrl={v.imageUrl}
                    fallbackIcon={<Salad className="h-5 w-5" />}
                    title={v.nameFr}
                    subtitle={`Ordre d'affichage : ${v.sortOrder}`}
                    badges={<Badges visible={v.isActive} archived={archived} />}
                    actions={
                      <ActionButton
                        action={archiveMenuItem}
                        hidden={{
                          kind: "vegetable",
                          id: v.id,
                          mode: archived ? "restore" : "archive",
                        }}
                        variant={archived ? "ghost" : "danger"}
                        confirmText={
                          archived
                            ? undefined
                            : `Supprimer « ${v.nameFr} » de la liste des légumes ? Les commandes passées ne changent pas.`
                        }
                      >
                        {archived ? (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                          </>
                        ) : (
                          <>
                            <Trash2 className="h-3.5 w-3.5" /> Supprimer
                          </>
                        )}
                      </ActionButton>
                    }
                  >
                    <AdminForm action={saveVegetable} submitLabel="Enregistrer les modifications">
                      <input type="hidden" name="id" value={v.id} />
                      <VegetableFields vegetable={v} />
                    </AdminForm>
                  </Row>
                );
              })}
            </ul>
          )}

          <AddPanel label="Ajouter un légume">
            <AdminForm action={saveVegetable} submitLabel="Ajouter le légume" resetOnSuccess>
              <VegetableFields vegetable={null} nextOrder={nextOrder(vegetables)} />
            </AdminForm>
          </AddPanel>
        </AdminSection>

        {/* ---------------------------------------------------------------- */}
        {/* Suppléments                                                      */}
        {/* ---------------------------------------------------------------- */}
        <AdminSection
          title={`Suppléments (${supplements.length})`}
          description="Options payantes en plus du plat (maximum 4 par plat, réglable dans Réglages)."
        >
          {supplements.length === 0 ? (
            <p className="rounded-2xl bg-cream px-4 py-5 text-sm text-forest/60">
              Aucun supplément proposé pour le moment.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {supplements.map((s) => {
                const archived = Boolean(s.archivedAt);
                return (
                  <Row
                    key={s.id}
                    imageUrl={s.imageUrl}
                    fallbackIcon={<Plus className="h-5 w-5" />}
                    title={s.nameFr}
                    subtitle={
                      <>
                        Prix : <strong className="text-forest">{formatDh(s.priceCents)}</strong>
                        {s.descriptionFr ? ` · ${s.descriptionFr}` : ""}
                      </>
                    }
                    badges={<Badges visible={s.isActive} archived={archived} />}
                    actions={
                      <ActionButton
                        action={archiveMenuItem}
                        hidden={{
                          kind: "supplement",
                          id: s.id,
                          mode: archived ? "restore" : "archive",
                        }}
                        variant={archived ? "ghost" : "danger"}
                        confirmText={
                          archived
                            ? undefined
                            : `Supprimer « ${s.nameFr} » de la carte ? Les commandes passées ne changent pas.`
                        }
                      >
                        {archived ? (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                          </>
                        ) : (
                          <>
                            <Trash2 className="h-3.5 w-3.5" /> Supprimer
                          </>
                        )}
                      </ActionButton>
                    }
                  >
                    <AdminForm action={saveSupplement} submitLabel="Enregistrer les modifications">
                      <input type="hidden" name="id" value={s.id} />
                      <SupplementFields supplement={s} />
                    </AdminForm>
                  </Row>
                );
              })}
            </ul>
          )}

          <AddPanel label="Ajouter un supplément">
            <AdminForm action={saveSupplement} submitLabel="Ajouter le supplément" resetOnSuccess>
              <SupplementFields supplement={null} nextOrder={nextOrder(supplements)} />
            </AdminForm>
          </AddPanel>
        </AdminSection>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Formulaires (champs partagés ajout / modification)
// ---------------------------------------------------------------------------

type ProteinItem = Protein;
type CarbItem = Carb;
type VegetableItem = Vegetable;
type SupplementItem = Supplement;

function ProteinFields({
  protein,
  families,
  nextOrder = 1,
}: {
  protein: ProteinItem | null;
  families: string[];
  nextOrder?: number;
}) {
  return (
    <FormGrid>
      <div>
        <label className="field-label" htmlFor={protein ? `p-fam-${protein.id}` : "p-fam-new"}>
          Famille
        </label>
        <input
          id={protein ? `p-fam-${protein.id}` : "p-fam-new"}
          name="family"
          list="protein-families"
          required
          maxLength={40}
          defaultValue={protein?.family ?? ""}
          placeholder="Poulet, Cheval ou Bœuf"
          className="field-input"
        />
        <datalist id="protein-families">
          {families.map((f) => (
            <option key={f} value={f} />
          ))}
        </datalist>
        <p className="mt-1 text-[0.7rem] text-forest/50">
          La famille sert à composer les offres (ex. 2 poulet + 1 bœuf).
        </p>
      </div>
      <div>
        <label className="field-label" htmlFor={protein ? `p-name-${protein.id}` : "p-name-new"}>
          Nom affiché
        </label>
        <input
          id={protein ? `p-name-${protein.id}` : "p-name-new"}
          name="nameFr"
          required
          maxLength={80}
          defaultValue={protein?.nameFr ?? ""}
          placeholder="Ex. Poulet herbes & citron"
          className="field-input"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor={protein ? `p-desc-${protein.id}` : "p-desc-new"}>
          Description (optionnel)
        </label>
        <input
          id={protein ? `p-desc-${protein.id}` : "p-desc-new"}
          name="descriptionFr"
          maxLength={400}
          defaultValue={protein?.descriptionFr ?? ""}
          className="field-input"
        />
      </div>
      <PriceField defaultValue={centsToDhInput(protein?.priceDeltaCents ?? 0)} />
      <OrderField defaultValue={protein?.sortOrder ?? nextOrder} />
      <div className="sm:col-span-2">
        <ImageUploadField defaultValue={protein?.imageUrl ?? ""} />
      </div>
      <div className="sm:col-span-2">
        <ActiveCheckbox defaultChecked={protein ? protein.isActive : true} />
      </div>
    </FormGrid>
  );
}

function CarbFields({ carb, nextOrder = 1 }: { carb: CarbItem | null; nextOrder?: number }) {
  return (
    <FormGrid>
      <div>
        <label className="field-label" htmlFor={carb ? `c-name-${carb.id}` : "c-name-new"}>
          Nom affiché
        </label>
        <input
          id={carb ? `c-name-${carb.id}` : "c-name-new"}
          name="nameFr"
          required
          maxLength={80}
          defaultValue={carb?.nameFr ?? ""}
          placeholder="Ex. Riz aux herbes"
          className="field-input"
        />
      </div>
      <div>
        <label className="field-label" htmlFor={carb ? `c-desc-${carb.id}` : "c-desc-new"}>
          Description (optionnel)
        </label>
        <input
          id={carb ? `c-desc-${carb.id}` : "c-desc-new"}
          name="descriptionFr"
          maxLength={400}
          defaultValue={carb?.descriptionFr ?? ""}
          className="field-input"
        />
      </div>
      <PriceField defaultValue={centsToDhInput(carb?.priceDeltaCents ?? 0)} />
      <OrderField defaultValue={carb?.sortOrder ?? nextOrder} />
      <div className="sm:col-span-2">
        <ImageUploadField defaultValue={carb?.imageUrl ?? ""} />
      </div>
      <label className="flex items-start gap-2 text-sm font-semibold text-forest">
        <input
          type="checkbox"
          name="isNoStarch"
          defaultChecked={carb?.isNoStarch ?? false}
          className="mt-0.5 h-4 w-4 accent-forest"
        />
        <span>
          « Sans féculent » : remplace les 200 g de glucides par une portion plus généreuse de
          légumes
        </span>
      </label>
      <ActiveCheckbox defaultChecked={carb ? carb.isActive : true} />
    </FormGrid>
  );
}

function VegetableFields({
  vegetable,
  nextOrder = 1,
}: {
  vegetable: VegetableItem | null;
  nextOrder?: number;
}) {
  return (
    <FormGrid>
      <div>
        <label className="field-label" htmlFor={vegetable ? `v-name-${vegetable.id}` : "v-name-new"}>
          Nom du légume
        </label>
        <input
          id={vegetable ? `v-name-${vegetable.id}` : "v-name-new"}
          name="nameFr"
          required
          maxLength={80}
          defaultValue={vegetable?.nameFr ?? ""}
          placeholder="Ex. Courgette"
          className="field-input"
        />
      </div>
      <OrderField defaultValue={vegetable?.sortOrder ?? nextOrder} />
      <div className="sm:col-span-2">
        <ImageUploadField defaultValue={vegetable?.imageUrl ?? ""} />
      </div>
      <div className="sm:col-span-2">
        <ActiveCheckbox defaultChecked={vegetable ? vegetable.isActive : true} />
      </div>
    </FormGrid>
  );
}

function SupplementFields({
  supplement,
  nextOrder = 1,
}: {
  supplement: SupplementItem | null;
  nextOrder?: number;
}) {
  return (
    <FormGrid>
      <div>
        <label
          className="field-label"
          htmlFor={supplement ? `s-name-${supplement.id}` : "s-name-new"}
        >
          Nom affiché
        </label>
        <input
          id={supplement ? `s-name-${supplement.id}` : "s-name-new"}
          name="nameFr"
          required
          maxLength={80}
          defaultValue={supplement?.nameFr ?? ""}
          placeholder="Ex. Supplément poulet"
          className="field-input"
        />
      </div>
      <div>
        <label className="field-label" htmlFor={supplement ? `s-desc-${supplement.id}` : "s-desc-new"}>
          Description (optionnel)
        </label>
        <input
          id={supplement ? `s-desc-${supplement.id}` : "s-desc-new"}
          name="descriptionFr"
          maxLength={400}
          defaultValue={supplement?.descriptionFr ?? ""}
          className="field-input"
        />
      </div>
      <PriceField
        name="price"
        label="Prix du supplément (DH)"
        hint="Ex. 10 pour un supplément poulet, 5 pour un supplément riz."
        defaultValue={centsToDhInput(supplement?.priceCents ?? 0)}
      />
      <OrderField defaultValue={supplement?.sortOrder ?? nextOrder} />
      <div className="sm:col-span-2">
        <ImageUploadField defaultValue={supplement?.imageUrl ?? ""} />
      </div>
      <div className="sm:col-span-2">
        <ActiveCheckbox defaultChecked={supplement ? supplement.isActive : true} />
      </div>
    </FormGrid>
  );
}
