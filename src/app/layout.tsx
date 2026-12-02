import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";
import { PreferencesProvider } from "@/components/providers/PreferencesProvider";
import { navCounts } from "@/lib/nav-counts";

export const metadata: Metadata = {
  title: {
    default: "NUSAFLORA OS — Nusantara Flora Intelligence",
    template: "%s · NUSAFLORA OS",
  },
  description:
    "SuperApp 7 Kingdom flora Nusantara: Herba-Scan pengenal golongan tanaman, cek interaksi jamu–obat, traceability farm-to-bottle, TKDL anti-biopiracy, dan dashboard pemerintah.",
  applicationName: "NUSAFLORA OS",
  keywords: [
    "tanaman obat Indonesia",
    "jamu",
    "Herba-Scan",
    "TKDL",
    "NUSA-PUSAKA",
    "CPOTB",
    "BPOM",
  ],
  authors: [{ name: "NUSAFLORA OS" }],
  openGraph: {
    title: "NUSAFLORA OS",
    description: "Satu Kamera Untuk 30.000 Tanaman Indonesia.",
    type: "website",
    locale: "id_ID",
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0B3D2E",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body>
        <a
          href="#konten-utama"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-xl focus:bg-deep focus:px-4 focus:py-2 focus:text-white"
        >
          Lompat ke konten utama
        </a>
        <PreferencesProvider>
          <AppShell counts={navCounts()}>{children}</AppShell>
        </PreferencesProvider>
      </body>
    </html>
  );
}
