import type { MetadataRoute } from "next";

/**
 * Manifest aplikasi web — yang membuat NUSAFLORA dapat dipasang di Android.
 *
 * ── DUA HAL YANG DIPUTUSKAN DI SINI, DAN ALASANNYA ─────────────────────────
 *
 * 1. `start_url: "/masuk"`.
 *    Permintaan Anda: yang muncul pertama saat aplikasi dibuka adalah halaman
 *    masuk. Saat dipasang dari layar utama, alamat pembuka ditentukan di sini,
 *    bukan oleh halaman yang sedang dibuka saat pemasangan.
 *
 *    Halaman itu tetap punya jalan keluar bernama "Baca tanpa akun", jadi ini
 *    pintu depan, bukan pengunci pintu — janji "membaca kitab tanpa akun"
 *    tetap berlaku.
 *
 * 2. `display: "standalone"`.
 *    Tanpa ini Android membuka aplikasi di dalam peramban lengkap dengan bilah
 *    alamat, dan hasilnya terasa seperti pintasan biasa, bukan aplikasi.
 *
 * `orientation` sengaja tidak dikunci: kitab ini dibaca pada tabel monograf
 * yang lebih nyaman mendatar, tetapi orang juga membaca sambil berdiri.
 */
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NUSAFLORA OS — Kitab Obat Nusantara",
    short_name: "NUSAFLORA",
    description:
      "Kitab obat Nusantara yang dapat ditelusuri: setiap monograf bersandar pada naskah dan sitasi, setiap resep menyebut status buktinya.",
    lang: "id",
    dir: "ltr",
    start_url: "/masuk",
    scope: "/",
    display: "standalone",
    background_color: "#F7FCFC",
    theme_color: "#0B3D2E",
    categories: ["health", "education", "books"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Baca kitab", short_name: "Kitab", url: "/kitab" },
      { name: "Pindai daun", short_name: "Pindai", url: "/scan" },
      { name: "Cek interaksi", short_name: "Interaksi", url: "/interaksi" },
    ],
  };
}
