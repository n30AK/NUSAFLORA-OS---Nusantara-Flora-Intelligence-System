/**
 * Ikon navigasi NUSAFLORA.
 *
 * ── KENAPA BUKAN EMOJI ────────────────────────────────────────────────────
 * Menu sebelumnya memakai emoji (🏠 📖 ✒️ ◍ ❧). Emoji tampil berbeda di
 * setiap perangkat, tidak dapat diwarnai, dan yang paling merusak: ukurannya
 * ditentukan font sistem sehingga baris menu tidak pernah rapi. Ikon di bawah
 * ini digambar pada satu kisi 24 × 24, tebal garis 1,6, sudut membulat — jadi
 * semua sejajar dan dapat diwarnai dengan `currentColor`.
 *
 * ── KENAPA GARIS, BUKAN BIDANG ────────────────────────────────────────────
 * Menu punya 29 butir dalam tiga kelompok. Bidang penuh pada 20 px menjadi
 * bubur; garis tipis tetap terbaca. Ikon yang sedang aktif diberi latar oleh
 * navigasinya, bukan oleh ikonnya sendiri.
 *
 * ── PRINSIP BENTUKNYA ─────────────────────────────────────────────────────
 * Setiap ikon harus dapat dikenali dari siluet pada 20 px, dan harus bermakna
 * di Nusantara — bukan lambang generik. Karena itu: rimpang, anyaman, wajik,
 * dan rumah panggung, bukan cakram penyimpanan atau roda gigi.
 */

import type { SVGProps } from "react";

export type IconName =
  | "beranda"
  | "kitab"
  | "pindai"
  | "naskah"
  | "ruang-kerja"
  | "lahan"
  | "sebaran"
  | "tania"
  | "kingdom"
  | "kontribusi"
  | "media"
  | "arsip"
  | "penelusuran"
  | "cari"
  | "batas"
  | "spesies"
  | "sertifikat"
  | "resep"
  | "budidaya"
  | "jelajah"
  | "interaksi"
  | "triage"
  | "konservasi"
  | "toko"
  | "lacak"
  | "sertifikasi"
  | "mitra"
  | "pusaka"
  | "pemerintah"
  | "data"
  | "riset"
  | "profil"
  | "medika"
  | "venenum"
  | "pangan"
  | "tani"
  | "horti"
  | "silva"
  | "gulma";

/**
 * Bentuk setiap ikon pada kisi 24 × 24.
 *
 * `stroke` dipasang di jalur induk, bukan di tiap elemen, supaya guratan tetap
 * seragam dan mudah diubah.
 */
const PATHS: Record<IconName, React.ReactNode> = {
  /* Rumah panggung: badan rumah, atap pelana, dan tiang — bukan rumah kotak. */
  beranda: (
    <>
      <path d="M3.5 11 12 4l8.5 7" />
      <path d="M5.5 9.8V19h13V9.8" />
      <path d="M9.5 19v-5h5v5" />
    </>
  ),
  /* Kitab: buku terbuka dengan tulang punggung di tengah. */
  kitab: (
    <>
      <path d="M12 6.5C10 5.2 7.5 4.8 4.5 5v12.5c3-.2 5.5.2 7.5 1.5" />
      <path d="M12 6.5c2-1.3 4.5-1.7 7.5-1.5v12.5c-3-.2-5.5.2-7.5 1.5" />
      <path d="M12 6.5V19" />
    </>
  ),
  /* Pindai: bingkai bidik dengan pelepah di dalamnya. */
  pindai: (
    <>
      <path d="M4 8.5V5.5A1.5 1.5 0 0 1 5.5 4h3" />
      <path d="M15.5 4h3A1.5 1.5 0 0 1 20 5.5v3" />
      <path d="M20 15.5v3A1.5 1.5 0 0 1 18.5 20h-3" />
      <path d="M8.5 20h-3A1.5 1.5 0 0 1 4 18.5v-3" />
      <path d="M12 8.5c-2 1.5-2.6 3.6-1.6 5.5 2.2.2 3.8-1.4 4.1-3.6" />
    </>
  ),
  /* Naskah: daun lontar bertumpuk dengan garis tulisan. */
  naskah: (
    <>
      <rect x="4.5" y="4.5" width="15" height="15" rx="2" />
      <path d="M8 9.5h8M8 13h8M8 16.5h5" />
    </>
  ),
  /* Ruang kerja: meja dengan empat pintu — bukan roda gigi. */
  "ruang-kerja": (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  /* Lahan: terasering — tiga garis lengkung bertingkat dengan saluran air. */
  lahan: (
    <>
      <path d="M3 17.5c3-3 6-3 9 0s6 3 9 0" />
      <path d="M3 12.5c3-3 6-3 9 0s6 3 9 0" />
      <path d="M9.5 4.5c1.8 2 1.8 4.2 0 6" />
      <path d="M14.5 4.5c-1.8 2-1.8 4.2 0 6" />
    </>
  ),
  /* Sebaran: kepulauan — empat bidang, bukan peta administrasi. */
  sebaran: (
    <>
      <path d="M4 8.5c1.6-1.6 3.4-1.6 5 0-.6 2.2-2.4 3-5 2.4z" />
      <path d="M14 5.5c2-.8 4 .2 4.8 2-.6 2-2.6 2.8-4.8 2z" />
      <path d="M6 15c2.4-1 4.6 0 5.4 2.2-2 1.8-4.4 1.8-6.4 0z" />
      <path d="M14.5 14.5c2.6-.6 4.6.6 5 2.6-2.2 1.6-4.4 1.2-5.6-1z" />
    </>
  ),
  /* NUSA-TANIA: timbangan pasar. */
  tania: (
    <>
      <path d="M12 4v15" />
      <path d="M5 6.5h14" />
      <path d="M7.5 6.5 5 12.5h5z" />
      <path d="M16.5 6.5 14 12.5h5z" />
      <path d="M8.5 19.5h7" />
    </>
  ),
  /* Kingdom: wajik berlapis seperti motif kain. */
  kingdom: (
    <>
      <path d="M12 3.5 20 12l-8 8.5L4 12z" />
      <path d="M12 8 16 12l-4 4-4-4z" />
    </>
  ),
  /* Kontribusi: tiga gerbang — dua tiang, satu palang di atas. */
  kontribusi: (
    <>
      <path d="M6 20V8l6-4 6 4v12" />
      <path d="M9.5 20v-6h5v6" />
    </>
  ),
  /* Media: bingkai foto dengan puncak gunung dan matahari. */
  media: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <circle cx="8.5" cy="10" r="1.6" />
      <path d="M3.8 16.5 9 12l3.5 3 3-2.5 4.7 4" />
    </>
  ),
  /* Arsip: kotak berkas bertumpuk dengan label. */
  arsip: (
    <>
      <rect x="3.5" y="6" width="17" height="13.5" rx="2" />
      <path d="M3.5 10h17" />
      <path d="M8.5 6V3.5h7V6" />
      <path d="M9.5 14h5" />
    </>
  ),
  /* Penelusuran hari ini: kalender dengan satu butir ditandai. */
  penelusuran: (
    <>
      <rect x="3.5" y="5.5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3.5V7M16 3.5V7" />
      <circle cx="12" cy="15" r="2.2" />
    </>
  ),
  /* Cari korpus: kaca pembesar di atas lembar bertulisan. */
  cari: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5 5" />
      <path d="M8 10.5h5M8 13h3" />
    </>
  ),
  /* Batas: garis pagar dengan palang. */
  batas: (
    <>
      <path d="M4 9.5h16M4 15h16" />
      <path d="M8 6v12M16 6v12" />
    </>
  ),
  /* Spesies: pelepah tunggal dengan tulang daun. */
  spesies: (
    <>
      <path d="M12 20V9" />
      <path d="M12 12.5c-3.4-.4-5.4-2.4-5.4-6 3.6 0 5.4 2 5.4 6z" />
      <path d="M12 9c3.4-.4 5.4-2.4 5.4-6-3.6 0-5.4 2-5.4 6z" />
    </>
  ),
  /* Sertifikat: lembar berstempel dengan pita. */
  sertifikat: (
    <>
      <rect x="3.5" y="4.5" width="13" height="15" rx="2" />
      <path d="M6.5 9h7M6.5 12.5h5" />
      <circle cx="16.5" cy="15.5" r="3.5" />
      <path d="M14.8 18.5 14 22l2.5-1.4L19 22l-.8-3.5" />
    </>
  ),
  /* Resep: cangkir seduhan dengan asap. */
  resep: (
    <>
      <path d="M4.5 10.5h11v5a4 4 0 0 1-4 4h-3a4 4 0 0 1-4-4z" />
      <path d="M15.5 12h2.2a2.3 2.3 0 0 1 0 4.6h-2.2" />
      <path d="M8 7.5c0-1.5 1-1.8 1-3M11.5 7.5c0-1.5 1-1.8 1-3" />
    </>
  ),
  /* Budidaya: rimpang bertunas. */
  budidaya: (
    <>
      <path d="M7 16.5c-1.5-2-1-4.5 1.5-5.5 2.5-1 4.5.5 6 1.5s3.5.5 4.5 2" />
      <path d="M11 11.5c-.5-2 .5-3.8 2.5-4.5.8 2-.2 3.8-2.5 4.5z" />
      <path d="M14 7.5c1.2-1.2 2.8-1.4 4.2-.4-.8 1.6-2.4 2-4.2.4z" />
    </>
  ),
  /* Jelajah: simpul-simpul yang saling terhubung. */
  jelajah: (
    <>
      <circle cx="6" cy="7" r="2.2" />
      <circle cx="18" cy="8" r="2.2" />
      <circle cx="9" cy="18" r="2.2" />
      <path d="M8 8.2 16 9M7.2 9 8.4 15.8M16.8 10l-6 6.4" />
    </>
  ),
  /* Interaksi: dua kapsul bersilang di dalam perisai. */
  interaksi: (
    <>
      <path d="M12 3.5 19 6v6c0 4-3 7-7 8.5C8 19 5 16 5 12V6z" />
      <path d="M8.5 12h7M12 8.5v7" />
    </>
  ),
  /* Triage: denyut nadi dengan panah lanjut. */
  triage: (
    <>
      <path d="M3 12.5h3.5L8.5 8l3 9 2.2-6 1.8 3h5" />
      <path d="M19 8.5v-3h-3" />
    </>
  ),
  /* Konservasi: perisai dengan pelepah di dalamnya. */
  konservasi: (
    <>
      <path d="M12 3.5 19 6.5v5.8c0 3.8-2.9 6.7-7 8.2-4.1-1.5-7-4.4-7-8.2V6.5z" />
      <path d="M12 16.5V10" />
      <path d="M12 12.5c-2.3-.3-3.6-1.7-3.6-4.1 2.5 0 3.6 1.4 3.6 4.1z" />
      <path d="M12 10.8c2.1-.3 3.3-1.5 3.3-3.7-2.3 0-3.3 1.3-3.3 3.7z" />
    </>
  ),
  /* Toko: bangunan dengan kanopi dan pintu. */
  toko: (
    <>
      <path d="M4 9.5 5.5 4h13L20 9.5" />
      <path d="M4 9.5c0 1.4 1 2.4 2.4 2.4S9 10.9 9 9.5c0 1.4 1 2.4 2.4 2.4S14 10.9 14 9.5c0 1.4 1 2.4 2.4 2.4S19 10.9 19 9.5" />
      <path d="M5.5 12v8h13v-8" />
      <path d="M10 20v-4.5h4V20" />
    </>
  ),
  /* Lacak: rantai tiga mata dengan anak panah. */
  lacak: (
    <>
      <path d="M9 15l6-6" />
      <path d="M7.5 17.5 5.5 19.5a3.2 3.2 0 0 1-4.5-4.5l3-3" transform="translate(3 0)" />
      <path d="M12.5 5.5 14.5 3.5a3.2 3.2 0 0 1 4.5 4.5l-3 3" />
    </>
  ),
  /* Sertifikasi: medali dengan pita. */
  sertifikasi: (
    <>
      <circle cx="12" cy="9.5" r="5.5" />
      <path d="M9 14.5 8 21l4-2 4 2-1-6.5" />
    </>
  ),
  /* Mitra: dua tangan berjabat — disederhanakan jadi dua lengkung berlawanan. */
  mitra: (
    <>
      <path d="M3.5 12.5 7 9l3 1.5 2 2" />
      <path d="M20.5 12.5 17 9l-3 1.5" />
      <path d="M7 9V6.5M17 9V6.5" />
      <path d="M12 12.5v6M8.5 17.5h7" />
    </>
  ),
  /* Pusaka: wadah/guci dengan penjaga di atasnya. */
  pusaka: (
    <>
      <path d="M6 10c0 5 2.4 8.5 6 8.5S18 15 18 10z" />
      <path d="M6 10h12" />
      <path d="M12 10V6.5" />
      <path d="M9.5 4.5 12 6l2.5-1.5" />
    </>
  ),
  /* Pemerintah: gedung berpilar. */
  pemerintah: (
    <>
      <path d="M3.5 9 12 4l8.5 5z" />
      <path d="M6 9v8M10 9v8M14 9v8M18 9v8" />
      <path d="M3.5 17.5h17M3.5 20h17" />
    </>
  ),
  /* Data: tiga batang grafik dengan sumbu. */
  data: (
    <>
      <path d="M4 4v16h16" />
      <path d="M8 16.5v-4M12 16.5v-7M16 16.5v-2.5" />
    </>
  ),
  /* Riset: kaca pembesar di atas halaman bergaris — pencarian sumber. */
  riset: (
    <>
      <rect x="3.5" y="4.5" width="11" height="14" rx="2" />
      <path d="M6.5 8.5h5M6.5 11.5h5" />
      <circle cx="16" cy="14" r="3.5" />
      <path d="M18.5 16.5 21 19" />
    </>
  ),
  /* Profil: kepala dan bahu. */
  profil: (
    <>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20c.8-4 3.8-6 7.5-6s6.7 2 7.5 6" />
    </>
  ),

  /*
   * ── KINGDOM ───────────────────────────────────────────────────────────
   * Tujuh lambang fungsional. Bentuknya meminjam tanda yang sudah bermakna
   * di Nusantara: obat (cangkir), racun (tengkorak dikurung), pangan (butir),
   * tani (cangkul), horti (bunga), silva (pohon), gulma (rumput liar).
   */
  medika: (
    <>
      <path d="M5 10h9v4.5a4.5 4.5 0 0 1-4.5 4.5h0A4.5 4.5 0 0 1 5 14.5z" />
      <path d="M14 11.5h2a2.2 2.2 0 0 1 0 4.4h-2" />
      <path d="M12.5 4v4M14.5 5.5h-4" />
    </>
  ),
  venenum: (
    <>
      <path d="M12 3.5 20 7v5.5c0 4.4-3.2 7.6-8 9-4.8-1.4-8-4.6-8-9V7z" />
      <circle cx="9.5" cy="11" r="1.5" />
      <circle cx="14.5" cy="11" r="1.5" />
      <path d="M10.5 15h3" />
    </>
  ),
  pangan: (
    <>
      <path d="M12 3.5c4.5 2.5 6.5 6.5 5.5 11-2.5 3.5-8.5 3.5-11 0-1-4.5 1-8.5 5.5-11z" />
      <path d="M12 6.5v11M9 10.5h6M9 14h6" />
    </>
  ),
  tani: (
    <>
      <path d="M7.5 20V9" />
      <path d="M7.5 9c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4z" />
      <path d="M7.5 12.5c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4z" />
      <path d="M14 20h6" />
    </>
  ),
  horti: (
    <>
      <circle cx="12" cy="9" r="3" />
      <path d="M12 6V3M12 15v-3M9 9H6M18 9h-3M9.9 6.9 7.8 4.8M16.2 13.2l-2.1-2.1M14.1 6.9l2.1-2.1M7.8 13.2l2.1-2.1" />
      <path d="M12 15v5" />
    </>
  ),
  silva: (
    <>
      <path d="M12 20v-4" />
      <path d="M12 16c-4 0-6.5-2.5-6.5-6 0-3.8 2.8-6.5 6.5-6.5S18.5 6.2 18.5 10c0 3.5-2.5 6-6.5 6z" />
      <path d="M12 7v9" />
    </>
  ),
  gulma: (
    <>
      <path d="M12 20V9" />
      <path d="M12 13c-3 0-5-1.8-5-5 3 0 5 1.8 5 5z" />
      <path d="M12 10c3 0 5-1.8 5-5-3 0-5 1.8-5 5z" />
      <path d="M6 20h12" />
    </>
  ),
};

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
}

/**
 * Satu ikon. Warnanya mengikuti `currentColor`, jadi ikon otomatis berubah
 * saat butir menu aktif — tanpa dua berkas gambar.
 */
export function Icon({ name, size = 24, strokeWidth = 1.6, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}

/** Semua nama ikon yang tersedia — dipakai uji kelengkapan navigasi. */
export const ICON_NAMES = Object.keys(PATHS) as IconName[];
