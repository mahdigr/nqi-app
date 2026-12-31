"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImageIcon, Loader2, Upload, X } from "lucide-react";

/**
 * Champ photo : envoie le fichier à /api/admin/upload (redimensionné en WebP)
 * et stocke l'URL dans un champ caché transmis au formulaire.
 */
export function ImageUploadField({
  name = "imageUrl",
  defaultValue,
  label = "Photo",
}: {
  name?: string;
  defaultValue?: string | null;
  label?: string;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Réinitialise l'aperçu quand le formulaire parent est remis à zéro après un ajout réussi.
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const onReset = () => {
      setUrl(defaultValue ?? "");
      setError(null);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [defaultValue]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!res.ok || !json?.url) {
        setError(json?.error ?? "Envoi impossible.");
        return;
      }
      setUrl(json.url);
    } catch {
      setError("Envoi impossible (problème réseau).");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="field-label">{label}</span>
      <input type="hidden" name={name} value={url} />
      <div className="flex items-center gap-3">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-forest/15 bg-cream">
          {url ? (
            <Image src={url} alt="" fill sizes="64px" unoptimized className="object-cover" />
          ) : (
            <ImageIcon className="h-5 w-5 text-forest/30" />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="btn-ghost"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            {busy ? "Envoi…" : url ? "Remplacer la photo" : "Choisir une photo"}
          </button>
          {url && (
            <button type="button" onClick={() => setUrl("")} className="btn-ghost text-red-700">
              <X className="h-3.5 w-3.5" /> Retirer
            </button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            onChange={onFile}
          />
        </div>
      </div>
      {error && <p className="mt-1 text-xs font-semibold text-red-700">{error}</p>}
      <p className="mt-1 text-[0.7rem] text-forest/50">
        JPG, PNG ou WebP, 8 Mo max. Redimensionnée automatiquement.
      </p>
    </div>
  );
}
