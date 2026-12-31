import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/auth";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = {
  title: "Espace gérant",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/admin");
  const { callbackUrl } = await searchParams;
  const safeCallback =
    typeof callbackUrl === "string" &&
    callbackUrl.startsWith("/admin") &&
    !callbackUrl.startsWith("/admin/login")
      ? callbackUrl
      : "/admin";

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex flex-col items-center text-center">
            <Image
              src="/brand/logo-nqi-128.png"
              alt="NQI Meal Prep"
              width={72}
              height={72}
              className="h-18 w-18 rounded-full shadow-card"
              priority
            />
            <p className="mt-3 text-2xl font-black tracking-tight text-forest">NQI Meal Prep</p>
            <p className="mt-1 text-sm font-semibold text-olive">Espace gérant</p>
          </div>

          <div className="card-nqi p-6 sm:p-7">
            <h1 className="text-xl font-extrabold tracking-tight text-forest">Connexion</h1>
            <p className="mb-5 mt-1 text-sm text-forest/60">
              Accès réservé à l&apos;équipe NQI. Saisis ton e-mail et ton mot de passe.
            </p>
            <LoginForm callbackUrl={safeCallback} />
          </div>

          <Link
            href="/"
            className="mt-6 inline-flex w-full items-center justify-center gap-1.5 text-sm font-semibold text-forest/60 hover:text-forest"
          >
            <ArrowLeft className="h-4 w-4" /> Retour au site
          </Link>
        </div>
      </div>
    </div>
  );
}
