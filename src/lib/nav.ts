/**
 * NUSAFLORA OS — satu sumber kebenaran untuk seluruh navigasi.
 *
 * ── MASALAH YANG DIPECAHKAN ───────────────────────────────────────────────
 * Sebelum berkas ini, menu ada di tiga tempat yang saling menyalin:
 * `AppShell` (bilah bawah, bilah atas, laci ponsel), `saya/page.tsx` (kartu
 * ruang kerja), dan `showcase/DeviceFrame` (tabular ponsel di halaman pamer).
 * Hasilnya bisa ditebak: laci ponsel menyebut "19 spesies · 101 resep" dua
 * rilis setelah korpus tumbuh menjadi 25 spesies dan 108 resep, halaman pamer
 * masih menampilkan emoji lama, dan sebelas rute hanya dapat dicapai lewat
 * laci yang tersembunyi di balik tombol di layar kecil.
 *
 * Sekarang ketiganya membaca berkas ini. Jumlah tidak pernah ditulis sebagai
 * angka; setiap butir menyebut KUNCI hitungan, dan angka aslinya diambil dari
 * korpus oleh server. Bertambahnya spesies otomatis memperbaiki keterangan
 * menu — tanpa ada yang perlu ingat memperbaruinya.
 *
 * ── MENGAPA SIDEBAR, BUKAN DAFTAR MEMANJANG ────────────────────────────────
 * Ada lebih dari tiga puluh tujuan. Daftar tunggal sepanjang itu bukan menu;
 * ia daftar isi yang memaksa orang menggulir dan membaca semuanya sebelum
 * memilih. Karena itu tujuan dikelompokkan menjadi lima bagian bertema, dan
 * di layar lebar kelima bagian itu duduk di kolom kiri sepanjang waktu — jadi
 * orang melihat seluruh peta aplikasi sekaligus, bukan satu bagian pada satu
 * waktu.
 */

import type { IconName } from "@/components/brand/Icon";

/**
 * Angka yang boleh ditampilkan di menu.
 *
 * Tidak ada angka yang ditulis langsung di menu. Bila butir menu ingin
 * menyebut jumlah, ia menyebut kuncinya di sini dan server mengisi nilainya
 * dari korpus. Menghapus angka yang ditulis tangan adalah satu-satunya cara
 * agar menu tidak pernah lagi berbohong tentang isi aplikasi.
 */
export interface NavCounts {
  readonly flora: number;
  readonly recipes: number;
  readonly manuscripts: number;
  readonly citations: number;
  readonly practices: number;
  readonly kingdoms: number;
  readonly funders: number;
  readonly agronomy: number;
  readonly provinces: number;
}

export type CountKey = keyof NavCounts;

export interface NavItem {
  readonly href: string;
  readonly label: string;
  /** Satu baris keterangan. Wajib: butir tanpa keterangan tidak dapat dinilai. */
  readonly desc: string;
  readonly icon: IconName;
  /** Bila ada, menu menampilkan angka dari korpus di samping label. */
  readonly countKey?: CountKey;
}

export interface NavGroup {
  readonly id: string;
  readonly title: string;
  /** Kalimat yang menjelaskan isi kelompok, bukan mengulang judulnya. */
  readonly hint: string;
  readonly icon: IconName;
  readonly items: readonly NavItem[];
}

/**
 * Kelima kelompok.
 *
 * Urutannya mengikuti perjalanan pemakaian, bukan abjad: orang datang untuk
 * mengenali tumbuhan (Rujukan), lalu ingin tahu cara menanamnya (Lahan),
 * lalu membuktikan asalnya (Bukti), lalu memastikan aman (Jaga), lalu
 * mengurus dirinya sendiri (Akun).
 */
export const NAV_GROUPS: readonly NavGroup[] = [
  {
    id: "rujukan",
    title: "Rujukan & Ilmu",
    hint: "Isi korpus: monograf, naskah, resep, budidaya.",
    icon: "kitab",
    items: [
      {
        href: "/kitab",
        label: "Kitab Obat",
        desc: "Farmakope hidup: monograf tiap spesies.",
        icon: "kitab",
        countKey: "flora",
      },
      {
        href: "/naskah",
        label: "Naskah Nusantara",
        desc: "Manuskrip dan praktik lisan yang dikutip.",
        icon: "naskah",
        countKey: "manuscripts",
      },
      {
        href: "/resep",
        label: "Resep & Ramuan",
        desc: "Setiap resep dengan status buktinya.",
        icon: "resep",
        countKey: "recipes",
      },
      {
        href: "/budidaya",
        label: "Cara Budidaya",
        desc: "Panduan agronomi yang bersitasi.",
        icon: "budidaya",
        countKey: "agronomy",
      },
      {
        href: "/spesies",
        label: "Profil Spesies",
        desc: "Indeks semua spesies dalam korpus.",
        icon: "spesies",
      },
      {
        href: "/kingdom",
        label: "Tujuh Kingdom",
        desc: "Medika, Venenum, Pangan, Tani, Horti, Silva, Gulma.",
        icon: "kingdom",
        countKey: "kingdoms",
      },
      {
        href: "/jelajah",
        label: "Jelajah Korpus",
        desc: "Peta hubungan naskah–resep–spesies.",
        icon: "jelajah",
      },
      {
        href: "/cari",
        label: "Cari Korpus",
        desc: "Telusuri spesies, resep, dan naskah sekaligus.",
        icon: "cari",
      },
    ],
  },
  {
    id: "lahan",
    title: "Lahan & Petani",
    hint: "Ilmu yang membuat bahan tetap tumbuh, dan harga yang layak.",
    icon: "lahan",
    items: [
      {
        href: "/lahan",
        label: "Pengetahuan Lahan",
        desc: "Subak, tumpang sari, sasi, pranata mangsa.",
        icon: "lahan",
        countKey: "practices",
      },
      {
        href: "/sebaran",
        label: "Sebaran & Produksi",
        desc: "Angka BPS 2022, provinsi demi provinsi.",
        icon: "sebaran",
        countKey: "provinces",
      },
      {
        href: "/tania",
        label: "NUSA-TANIA",
        desc: "Harga komoditas dan catatan budidaya.",
        icon: "tania",
      },
      {
        href: "/telusur",
        label: "Penelusuran Hari Ini",
        desc: "Satu resep dan satu tumbuhan, berganti tiap hari.",
        icon: "penelusuran",
      },
      {
        href: "/kontribusi",
        label: "Kontribusi Pengetahuan",
        desc: "Kirim resep atau koreksi lewat tiga gerbang.",
        icon: "kontribusi",
      },
      {
        href: "/kontribusi/status",
        label: "Cek Tiket Kiriman",
        desc: "Pantau sampai tahap mana kiriman Anda.",
        icon: "penelusuran",
      },
      {
        href: "/media",
        label: "Media Komunitas",
        desc: "Foto dan video peserta, ditandai ilustratif.",
        icon: "media",
      },
      {
        href: "/batas",
        label: "Batas Penyimpanan",
        desc: "Apa yang boleh masuk dan sampai kapan disimpan.",
        icon: "batas",
      },
    ],
  },
  {
    id: "bukti",
    title: "Bukti & Kemitraan",
    hint: "Dari lahan ke sertifikat: rantai yang dapat diperiksa.",
    icon: "sertifikat",
    items: [
      {
        href: "/sertifikat",
        label: "Sertifikat Provenans",
        desc: "Bukti asal yang dapat dihitung ulang.",
        icon: "sertifikat",
      },
      {
        href: "/sertifikasi",
        label: "Sertifikasi Digital",
        desc: "Selaras IRCC dan WIPO GRATK.",
        icon: "sertifikasi",
      },
      {
        href: "/lacak",
        label: "Lacak Asal",
        desc: "Tujuh tahap dari kebun sampai rak.",
        icon: "lacak",
      },
      {
        href: "/toko",
        label: "Farm-to-Bottle",
        desc: "Rantai bets dan kode QR kemasan.",
        icon: "toko",
      },
      {
        href: "/konservasi",
        label: "Risiko Konservasi",
        desc: "Spesies yang bisa hilang dan tekanannya.",
        icon: "konservasi",
      },
      {
        href: "/pusaka",
        label: "NUSA-PUSAKA",
        desc: "Perlindungan pengetahuan adat.",
        icon: "pusaka",
      },
      {
        href: "/mitra",
        label: "Direktori Pendanaan",
        desc: "Program pembiayaan yang benar-benar ada.",
        icon: "mitra",
        countKey: "funders",
      },
      {
        href: "/pemerintah",
        label: "Dashboard Pemerintah",
        desc: "Data agregat kawasan untuk pengambil keputusan.",
        icon: "pemerintah",
      },
      {
        href: "/data",
        label: "Data Terbuka",
        desc: "Ekspor JSON berskema dengan blok provenans.",
        icon: "data",
      },
      {
        href: "/arsip",
        label: "Arsip Rujukan",
        desc: "Lembaga, pustaka, dan bacaan luar yang dikurasi.",
        icon: "arsip",
      },
    ],
  },
  {
    id: "jaga",
    title: "Jaga & Tanya",
    hint: "Sebelum memakai apa pun: periksa dulu.",
    icon: "triage",
    items: [
      {
        href: "/statistik",
        label: "Statistik Pemakaian",
        desc: "Berapa kali dibuka dan berapa pembaca — tanpa pelacakan.",
        icon: "data",
      },
      {
        href: "/triage",
        label: "Triage Gejala",
        desc: "Tanda bahaya yang harus diperiksa lebih dulu.",
        icon: "triage",
      },
      {
        href: "/interaksi",
        label: "Cek Interaksi Jamu–Obat",
        desc: "Warfarin, antihipertensi, dan sejenisnya.",
        icon: "interaksi",
      },
      {
        href: "/pustaka-taru",
        label: "Pustaka Taru",
        desc: "Pendamping yang membaca korpus bersama Anda.",
        icon: "medika",
      },
      {
        href: "/riset",
        label: "Penelusuran Sumber",
        desc: "Antrean usulan sumber dan jawabannya.",
        icon: "riset",
      },
    ],
  },
  {
    id: "akun",
    title: "Akun & Tampilan",
    hint: "Ukuran teks, kontras, dan data Anda.",
    icon: "profil",
    items: [
      /*
       * ── PINTU MASUK WARGA SUDAH TIDAK ADA ────────────────────────────
       * Aplikasi Nusaflora dan dashboard admin kini dua aplikasi yang
       * berbagi satu basis data. Akun pengelola dikelola dari dashboard,
       * dan aplikasi publik tidak lagi menawarkan pendaftaran maupun login.
       *
       * Rute `/masuk` dan `/api/akun/*` masih ada di kode selama masa
       * pemindahan: menghapusnya sekaligus akan membuat kiriman kontribusi
       * yang masih menyebut nomor tiketnya kehilangan riwayat. Menu ini
       * tidak lagi menautkannya.
       */
      {
        href: "/saya",
        label: "Peta Aplikasi",
        desc: "Semua tujuan dalam satu halaman.",
        icon: "ruang-kerja",
      },
      {
        href: "/profil",
        label: "Profil & Aksesibilitas",
        desc: "Mode Mbah, kontras tinggi, dan hak data.",
        icon: "profil",
      },
      {
        href: "/kredit-foto",
        label: "Kredit Foto",
        desc: "Foto siapa, lisensi apa, dan berkas aslinya.",
        icon: "media",
      },
      {
        href: "/kebijakan",
        label: "Syarat & Privasi",
        desc: "Apa yang disimpan, dan bagian mana yang contoh.",
        icon: "batas",
      },
      {
        href: "/pamer",
        label: "Pamer Layar",
        desc: "Tampilan aplikasi di dalam bingkai ponsel.",
        icon: "media",
      },
    ],
  },
] as const;

/**
 * Beranda tidak punya kelompok — ia bukan tujuan di dalam peta, melainkan
 * pintu masuknya. Karena itu tidak dimasukkan ke `NAV_GROUPS`; sidebar
 * menandai beranda lewat lambang di puncaknya.
 */

/** Bilah bawah di ponsel: lima tujuan yang paling sering dipakai. */
export const PRIMARY_NAV = [
  { href: "/", label: "Beranda", icon: "beranda", exact: true },
  { href: "/kitab", label: "Kitab", icon: "kitab", exact: false },
  {
    href: "/scan",
    label: "Pindai",
    icon: "pindai",
    exact: false,
    center: true,
  },
  { href: "/lahan", label: "Lahan", icon: "lahan", exact: false },
  { href: "/saya", label: "Saya", icon: "ruang-kerja", exact: false },
] as const satisfies readonly {
  href: string;
  label: string;
  icon: IconName;
  exact: boolean;
  center?: boolean;
}[];

/** Semua tujuan, diratakan. Dipakai penyaring di dalam sidebar. */
export const NAV_FLAT: readonly NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/**
 * Butir yang sedang aktif untuk sebuah rute.
 *
 * Pencocokan memakai awalan segmen (`/kitab/sp-kunyit` cocok dengan `/kitab`)
 * tetapi menghormati batas `/`, supaya `/saya` tidak dianggap berada di dalam
 * `/sa`. Bila dua butir cocok, yang terpanjang menang — itu yang paling tepat.
 */
export function activeIn(
  pathname: string,
  groups: readonly NavGroup[] = NAV_GROUPS,
): { group: NavGroup; item: NavItem } | null {
  let best: { group: NavGroup; item: NavItem } | null = null;
  for (const group of groups) {
    for (const item of group.items) {
      const match =
        item.href === "/"
          ? pathname === "/"
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (match && (!best || item.href.length > best.item.href.length))
        best = { group, item };
    }
  }
  return best;
}
