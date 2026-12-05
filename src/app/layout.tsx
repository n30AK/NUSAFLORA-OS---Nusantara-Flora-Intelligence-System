import type { Metadata, Viewport } from "next";
/*
 * Tiga peran tipografi MediCio, di-host sendiri lewat @fontsource — bukan CDN.
 * Memuatnya dari Google Fonts berarti setiap kunjungan mengirim alamat IP
 * pembaca ke pihak ketiga, dan korpus ini menyatakan tidak melakukannya.
 */
import "@fontsource-variable/roboto"; // isi & paragraf
import "@fontsource-variable/raleway"; // judul
import "@fontsource/poppins/500.css"; // navigasi (500 = medium)
import "@fontsource/poppins/600.css";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";
import { ServiceWorker } from "@/components/pwa/ServiceWorker";
import { DurasiKunjungan } from "@/components/pwa/DurasiKunjungan";
import { PreferencesProvider } from "@/components/providers/PreferencesProvider";
import { navCounts } from "@/lib/nav-counts";
import { bacaUbahanMenu } from "@/lib/ops/cms";
import { naikkanNav, navUtama } from "@/lib/ops/nav-hidup";
import { bacaKorpus } from "@/lib/ops/korpus";
import { pasangKorpus } from "@/lib/codex";
import { PRIMARY_NAV } from "@/lib/nav";

export const metadata: Metadata = {
  title: {
    default: "NUSAFLORA OS — Nusantara Flora Intelligence",
    template: "%s · NUSAFLORA OS",
  },
  description:
    "Kitab obat Nusantara yang dapat ditelusuri: setiap monograf bersandar pada naskah dan sitasi, setiap resep menyebut status buktinya, dan setiap klaim menyebut batasnya.",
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
    description:
      "Kitab obat Nusantara yang dapat ditelusuri — monograf, naskah, dan resep dengan sumbernya.",
    type: "website",
    locale: "id_ID",
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
  /*
   * iOS tidak membaca manifest untuk mode berdiri sendiri; ia membaca
   * `appleWebApp`. Tanpa ini, aplikasi yang dipasang di iPhone tetap terbuka
   * dengan bilah alamat Safari — terasa seperti pintasan, bukan aplikasi.
   */
  appleWebApp: {
    capable: true,
    title: "NUSAFLORA",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B3D2E",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  /*
   * ── MENU YANG DAPAT DIUBAH DARI DASHBOARD ────────────────────────────
   * Susunan aslinya tetap di `nav.ts`. Yang diambil di sini hanyalah LAPISAN
   * UBAH: butir yang disembunyikan, diurutkan ulang, atau diganti judulnya.
   *
   * `bacaUbahanMenu` tidak pernah melempar dan hasilnya disimpan satu menit
   * di memori proses. Jadi biaya per halaman hampir nol, dan bila basis data
   * tidak terjangkau menunya kembali seperti di kode — aplikasi tidak pernah
   * tampil tanpa navigasi.
   */
  const ubahan = await bacaUbahanMenu().catch(() => []);

  /*
   * ── KORPUS YANG BERLAKU ─────────────────────────────────────────────
   * Lapisan suntingan dimuat sekali per permintaan, di sini, lalu semua
   * pembaca sinkron (`getAllFlora`, `getFlora`) memakai salinannya. Tanpa
   * ini, halaman yang diprarender akan terus menampilkan korpus kode
   * sementara dashboard berkata suntingannya sudah tersimpan.
   *
   * Aman bila gagal: `bacaKorpus` tidak melempar, dan salinan bawaannya
   * adalah korpus kode.
   */
  const korpus = await bacaKorpus();
  pasangKorpus(korpus.flora);

  const groups = naikkanNav(ubahan);
  const primary = navUtama(ubahan, PRIMARY_NAV);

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
          <AppShell counts={navCounts()} groups={groups} primary={primary}>
            {children}
          </AppShell>
        </PreferencesProvider>
        {/* Didaftarkan di luar AppShell: service worker bekerja untuk seluruh
            asal, bukan untuk satu pohon komponen. */}
        <ServiceWorker />
        {/* Durasi kunjungan: satu angka, dikirim saat halaman ditinggalkan. */}
        <DurasiKunjungan />
      </body>
    </html>
  );
}
