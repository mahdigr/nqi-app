import type { Metadata, Viewport } from "next";
import { Inter, Tajawal } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const tajawal = Tajawal({
  subsets: ["arabic"],
  weight: ["400", "500", "700", "800"],
  variable: "--font-tajawal",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "NQI Meal Prep Casablanca — Bien manger au quotidien, sans avoir à cuisiner",
    template: "%s | NQI Meal Prep",
  },
  description:
    "Meal prep à Casablanca : repas équilibrés, généreux et personnalisables, préparés chaque jour et livrés midi ou soir. À partir de 40 DH. Paiement à la livraison, ou à l'avance pour les offres.",
  keywords: [
    "meal prep Casablanca",
    "repas sains Casablanca",
    "livraison repas Casablanca",
    "NQI",
    "NQI Meal Prep",
    "repas équilibrés",
    "poulet cheval bœuf",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fr_MA",
    siteName: "NQI Meal Prep",
    title: "NQI Meal Prep — Bien manger au quotidien, sans avoir à cuisiner",
    description:
      "Repas équilibrés, généreux et préparés chaque jour à Casablanca. Livraison MIDI ou SOIR. Paiement à la livraison, ou à l'avance pour les offres.",
    url: "/",
    images: [{ url: "/brand/logo-nqi-1024.png", width: 1024, height: 1024, alt: "NQI Meal Prep" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "NQI Meal Prep Casablanca",
    description: "Bien manger au quotidien, sans avoir à cuisiner.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0F220F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      dir="ltr"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${tajawal.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
