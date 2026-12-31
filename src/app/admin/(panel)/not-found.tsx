import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="card-nqi mx-auto max-w-md p-8 text-center">
      <p className="text-4xl font-black text-forest">404</p>
      <h1 className="mt-2 text-lg font-extrabold text-forest">Élément introuvable</h1>
      <p className="mt-1 text-sm text-forest/60">
        Cet élément n&apos;existe pas ou a été supprimé.
      </p>
      <Link href="/admin" className="btn-dark mt-5">
        Retour au tableau de bord
      </Link>
    </div>
  );
}
