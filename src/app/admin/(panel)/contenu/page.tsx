import { HelpCircle, Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import {
  deleteFaq,
  saveContent,
  saveFaq,
} from "@/app/actions/admin-catalog";
import { AdminForm } from "@/components/admin/AdminForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { AddPanel, AdminHint, AdminPageHeader, AdminSection } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Textes & FAQ" };

type BlockMeta = {
  key: string;
  label: string;
  hint?: string;
  image?: boolean;
  long?: boolean;
  placeholder?: string;
};

type BlockGroup = { title: string; description?: string; blocks: BlockMeta[] };

const GROUPS: BlockGroup[] = [
  {
    title: "Accueil — héros",
    description: "Le premier écran vu par les visiteurs, avec les photos des plats.",
    blocks: [
      { key: "hero.eyebrow", label: "Sur-titre (au-dessus du grand titre)", placeholder: "Meal prep à Casablanca" },
      { key: "hero.title", label: "Grand titre", placeholder: "Bien manger au quotidien…", long: true },
      { key: "hero.subtitle", label: "Texte d'introduction", long: true },
      { key: "hero.cta", label: "Texte du bouton principal", hint: "Affiché aussi dans l'en-tête.", placeholder: "Composer mon plat" },
      { key: "hero.visual_title", label: "Légende sur la photo principale", hint: "Petit texte blanc en bas de la grande photo.", placeholder: "Préparé chaque jour à Casablanca" },
      { key: "hero.image", label: "Photo principale", hint: "Format vertical conseillé (portrait).", image: true },
      { key: "hero.image2", label: "Photo de la pastille orange", hint: "Petite photo ronde affichée sur la vignette « 150 g de protéine ».", image: true },
      { key: "hero.image3", label: "Photo ronde en haut à droite", hint: "Petite photo circulaire décorative (visible sur ordinateur).", image: true },
    ],
  },
  {
    title: "Marque & slogans",
    blocks: [
      { key: "brand.slogan", label: "Slogan", hint: "Affiché dans le bandeau vert et dans le pied de page.", placeholder: "Mange bien. Mange copieux. Paye juste." },
      { key: "brand.signature", label: "Signature", hint: "Petit texte en orange dans le bandeau vert.", placeholder: "BON • COPIEUX • ÉQUILIBRÉ" },
    ],
  },
  {
    title: "Contenu d'un plat",
    description: "Les trois chiffres clés affichés sous le bandeau.",
    blocks: [
      { key: "facts.protein", label: "Protéine", placeholder: "150 g de source de protéine mesurée cuite" },
      { key: "facts.carbs", label: "Glucides", placeholder: "200 g de source de glucides" },
      { key: "facts.veggies", label: "Légumes", placeholder: "+ légumes sautés" },
    ],
  },
  {
    title: "Comment ça marche",
    blocks: [
      { key: "how.title", label: "Titre de la section", placeholder: "Comment ça marche" },
      { key: "how.subtitle", label: "Sous-titre", long: true },
      { key: "how.step1.title", label: "Étape 1 — titre" },
      { key: "how.step1.text", label: "Étape 1 — texte", long: true },
      { key: "how.step2.title", label: "Étape 2 — titre" },
      { key: "how.step2.text", label: "Étape 2 — texte", long: true },
      { key: "how.step3.title", label: "Étape 3 — titre" },
      { key: "how.step3.text", label: "Étape 3 — texte", long: true },
    ],
  },
  {
    title: "Configurateur & offres",
    blocks: [
      { key: "config.title", label: "Titre du configurateur", placeholder: "Compose ton plat" },
      { key: "config.subtitle", label: "Sous-titre du configurateur", long: true },
      { key: "offers.title", label: "Titre de la section offres", placeholder: "Nos offres" },
      { key: "offers.subtitle", label: "Sous-titre de la section offres", long: true },
    ],
  },
  {
    title: "Zones & livraison",
    blocks: [
      { key: "zones.title", label: "Titre de la section livraison", placeholder: "Zones et horaires de livraison" },
      { key: "zones.subtitle", label: "Sous-titre", long: true },
      { key: "zones.districts", label: "Quartiers desservis", hint: "Affiché en majuscules dans la section livraison et le pied de page. Sépare-les par •", placeholder: "OULFA • HAY HASSANI • SIDI MAAROUF • ZÉNITH • CFC" },
      { key: "zones.image", label: "Photo de la section livraison", hint: "Photo affichée à droite des horaires (format paysage).", image: true },
    ],
  },
  {
    title: "FAQ, contact & pied de page",
    blocks: [
      { key: "faq.title", label: "Titre de la FAQ", placeholder: "Questions fréquentes" },
      { key: "contact.title", label: "Titre du bloc contact", placeholder: "Une question ?" },
      { key: "contact.text", label: "Texte du bloc contact", long: true },
      { key: "footer.text", label: "Texte du pied de page", long: true },
    ],
  },
];

function BlockForm({ meta, value, imageUrl }: { meta: BlockMeta; value: string; imageUrl: string | null }) {
  const showText = !meta.image;
  return (
    <AdminForm action={saveContent} submitLabel="Enregistrer">
      <input type="hidden" name="key" value={meta.key} />
      <div className="space-y-3">
        {showText &&
          (meta.long ? (
            <textarea
              name="valueFr"
              rows={2}
              maxLength={2000}
              defaultValue={value}
              placeholder={meta.placeholder}
              className="field-input"
            />
          ) : (
            <input
              name="valueFr"
              type="text"
              maxLength={2000}
              defaultValue={value}
              placeholder={meta.placeholder}
              className="field-input"
            />
          ))}
        {meta.image && <ImageUploadField defaultValue={imageUrl ?? ""} label="Photo" />}
      </div>
    </AdminForm>
  );
}

export default async function AdminContenuPage() {
  const [blocks, faqs] = await Promise.all([
    prisma.contentBlock.findMany(),
    prisma.faqItem.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
  ]);
  const blockMap = new Map(blocks.map((b) => [b.key, b]));
  const nextFaqOrder = faqs.reduce((max, f) => Math.max(max, f.sortOrder), 0) + 1;

  return (
    <>
      <AdminPageHeader
        title="Textes & FAQ"
        description="Tous les textes et photos de la page d'accueil, ainsi que les questions fréquentes. Chaque modification est visible immédiatement sur le site."
      />

      <div className="space-y-5">
        <AdminHint>
          Les champs laissés vides affichent le texte par défaut du site. Pour les photos, utilise de
          vraies photos NQI (JPG, PNG ou WebP, 8 Mo max) : elles sont redimensionnées
          automatiquement.
        </AdminHint>

        {GROUPS.map((group) => (
          <AdminSection key={group.title} title={group.title} description={group.description}>
            <div className="grid gap-4 lg:grid-cols-2">
              {group.blocks.map((meta) => {
                const b = blockMap.get(meta.key);
                return (
                  <div
                    key={meta.key}
                    className="rounded-2xl border border-forest/10 bg-cream/40 p-4"
                  >
                    <p className="text-sm font-extrabold text-forest">{meta.label}</p>
                    {meta.hint && <p className="mt-0.5 text-xs text-forest/55">{meta.hint}</p>}
                    <div className="mt-2.5">
                      <BlockForm meta={meta} value={b?.valueFr ?? ""} imageUrl={b?.imageUrl ?? null} />
                    </div>
                  </div>
                );
              })}
            </div>
          </AdminSection>
        ))}

        {/* -------------------------------------------------------------- */}
        {/* FAQ                                                            */}
        {/* -------------------------------------------------------------- */}
        <AdminSection
          title={`Questions fréquentes (${faqs.length})`}
          description="Affichées dans la section FAQ et reprises dans les données structurées Google (FAQPage)."
        >
          {faqs.length === 0 ? (
            <p className="rounded-2xl bg-cream px-4 py-5 text-sm text-forest/60">
              Aucune question pour le moment. Ajoute la première ci-dessous.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {faqs.map((f) => (
                <li key={f.id} className="rounded-2xl border border-forest/10 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-[200px] flex-1">
                      <p className="flex items-start gap-2 text-sm font-extrabold text-forest">
                        <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-olive" />
                        {f.questionFr}
                      </p>
                      <p className="mt-1 pl-6 text-xs leading-relaxed text-forest/60">{f.answerFr}</p>
                      <span className="ml-6 mt-1.5 inline-flex gap-1.5">
                        {f.isActive ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[0.65rem] font-bold text-emerald-700">
                            Affichée
                          </span>
                        ) : (
                          <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[0.65rem] font-bold text-forest/60">
                            Masquée
                          </span>
                        )}
                        <span className="rounded-full bg-cream px-2 py-0.5 text-[0.65rem] font-bold text-forest/50">
                          Ordre {f.sortOrder}
                        </span>
                      </span>
                    </div>
                    <ActionButton
                      action={deleteFaq}
                      hidden={{ id: f.id }}
                      variant="danger"
                      confirmText={`Supprimer définitivement la question « ${f.questionFr} » ?`}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Supprimer
                    </ActionButton>
                  </div>
                  <details className="group mt-2">
                    <summary className="ml-6 inline-flex cursor-pointer list-none items-center gap-1 text-xs font-extrabold text-orange-600 underline-offset-2 hover:underline [&::-webkit-details-marker]:hidden">
                      <span className="group-open:hidden">Modifier cette question</span>
                      <span className="hidden group-open:inline">Fermer</span>
                    </summary>
                    <div className="mt-3 border-t border-forest/10 pt-4">
                      <AdminForm action={saveFaq} submitLabel="Enregistrer les modifications">
                        <input type="hidden" name="id" value={f.id} />
                        <FaqFields
                          questionFr={f.questionFr}
                          answerFr={f.answerFr}
                          sortOrder={f.sortOrder}
                          isActive={f.isActive}
                          prefix={f.id}
                        />
                      </AdminForm>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}

          <AddPanel label="Ajouter une question">
            <AdminForm action={saveFaq} submitLabel="Ajouter la question" resetOnSuccess>
              <FaqFields questionFr="" answerFr="" sortOrder={nextFaqOrder} isActive prefix="new" />
            </AdminForm>
          </AddPanel>
        </AdminSection>
      </div>
    </>
  );
}

function FaqFields({
  questionFr,
  answerFr,
  sortOrder,
  isActive,
  prefix,
}: {
  questionFr: string;
  answerFr: string;
  sortOrder: number;
  isActive: boolean;
  prefix: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-6">
      <div className="sm:col-span-4">
        <label className="field-label" htmlFor={`faq-q-${prefix}`}>
          Question
        </label>
        <input
          id={`faq-q-${prefix}`}
          name="questionFr"
          required
          maxLength={300}
          defaultValue={questionFr}
          placeholder="Ex. Livrez-vous à mon quartier ?"
          className="field-input"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor={`faq-sort-${prefix}`}>
          Ordre d&apos;affichage
        </label>
        <input
          id={`faq-sort-${prefix}`}
          name="sortOrder"
          type="number"
          min="0"
          max="999"
          defaultValue={sortOrder}
          className="field-input"
        />
      </div>
      <div className="sm:col-span-6">
        <label className="field-label" htmlFor={`faq-a-${prefix}`}>
          Réponse
        </label>
        <textarea
          id={`faq-a-${prefix}`}
          name="answerFr"
          required
          rows={3}
          maxLength={1500}
          defaultValue={answerFr}
          placeholder="Réponse claire et concise…"
          className="field-input"
        />
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold text-forest sm:col-span-6">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={isActive}
          className="h-4 w-4 accent-forest"
        />
        Afficher cette question sur le site
      </label>
    </div>
  );
}
