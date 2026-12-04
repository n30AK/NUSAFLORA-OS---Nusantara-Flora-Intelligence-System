/**
 * NUSAFLORA OS — menu yang dapat diubah dari dashboard.
 *
 * ── LAPISAN UBAH, BUKAN SALINAN ────────────────────────────────────────────
 * Susunan menu yang sebenarnya tetap di `nav.ts` — berkas yang dapat diaudit
 * lewat Git, dan yang tetap menjadi sumber kebenaran. Modul ini menerapkan
 * perubahan di atasnya: menyembunyikan, mengurutkan ulang, mengganti judul,
 * dan menambahkan butir baru.
 *
 * Konsekuensinya disengaja: bila basis data tidak dapat dihubungi, menunya
 * kembali seperti di kode. Aplikasi tidak pernah tampil tanpa navigasi.
 *
 * ── BUTIR YANG MENUNJUK HALAMAN YANG TIDAK ADA ─────────────────────────────
 * Pemilik aplikasi memilih untuk mengizinkan butir baru menunjuk halaman mana
 * pun. Itu berarti tautan mati mungkin terjadi. Karena itu setiap butir baru
 * diperiksa terhadap daftar rute yang benar-benar ada (`RUTE_APLIKASI`), dan
 * butir yang tidak cocok ditandai di dashboard — bukan dibiarkan diam-diam
 * tampil sebagai tautan yang mengecewakan.
 */
import type { IconName } from "@/components/brand/Icon";
import {
  NAV_GROUPS,
  type NavCounts,
  type NavGroup,
  type NavItem,
} from "@/lib/nav";

/** Satu baris ubahan menu, sebagaimana disimpan di `ops_menu`. */
export interface UbahanMenu {
  readonly href: string;
  readonly grup?: string | null;
  readonly judul?: string | null;
  readonly keterangan?: string | null;
  readonly ikon?: string | null;
  readonly urutan?: number | null;
  readonly tampil: boolean;
  readonly buatan: boolean;
}

/**
 * Rute yang benar-benar ada di aplikasi.
 *
 * Dipakai untuk memeriksa butir menu buatan dashboard. Daftar ini SENGAJA
 * ditulis tangan dan tidak diambil dari sistem berkas: nilainya ikut ke
 * peramban, dan memindai `app/` saat waktu jalan tidak mungkin di Cloudflare
 * Workers.
 *
 * Uji `naikkan-nav.test.ts` memastikan setiap entri di sini benar-benar
 * memiliki berkas `page.tsx` — jadi daftar ini tidak dapat menyimpang dari
 * kenyataan tanpa ada yang gagal.
 */
export const RUTE_APLIKASI: readonly string[] = [
  "/",
  "/arsip",
  "/batas",
  "/budidaya",
  "/cari",
  "/data",
  "/interaksi",
  "/jelajah",
  "/kebijakan",
  "/kingdom",
  "/kitab",
  "/konservasi",
  "/kontribusi",
  "/kontribusi/status",
  "/kredit-foto",
  "/lacak",
  "/lahan",
  "/luring",
  "/media",
  "/mitra",
  "/naskah",
  "/pamer",
  "/pemerintah",
  "/profil",
  "/pusaka",
  "/pustaka-taru",
  "/resep",
  "/riset",
  "/saya",
  "/scan",
  "/sebaran",
  "/sertifikasi",
  "/sertifikat",
  "/spesies",
  "/statistik",
  "/tania",
  "/telusur",
  "/toko",
  "/triage",
];

/** Apakah sebuah href menunjuk halaman yang ada? */
export function ruteAda(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  const bersih = href.length > 1 ? href.replace(/\/+$/, "") : href;
  return RUTE_APLIKASI.includes(bersih);
}

/**
 * Menerapkan ubahan ke susunan menu dari kode.
 *
 * Aturannya, berurutan:
 *   1. Butir dari kode dipertahankan walau tidak punya baris ubahan.
 *   2. `tampil: false` mengeluarkan butir dari navigasi. Halamannya tetap
 *      dapat dibuka lewat URL — dashboard menyebutkan itu.
 *   3. `judul`/`keterangan`/`ikon` mengganti nilai dari kode bila diisi.
 *   4. Butir buatan (tidak ada di kode) ditambahkan ke grupnya.
 *   5. Urutan: butir yang punya `urutan` didahulukan menurut angka itu;
 *      sisanya mengikuti urutan aslinya. Menu tanpa urutan tidak berubah.
 *
 * Urutan kosong dikembalikan apa adanya: menu tidak pernah boleh kosong.
 */
export function naikkanNav(
  ubahan: readonly UbahanMenu[],
  dasar: readonly NavGroup[] = NAV_GROUPS,
): readonly NavGroup[] {
  const peta = new Map(ubahan.map((u) => [u.href, u]));
  const idGrup = new Set(dasar.map((g) => g.id));

  const hasil: NavGroup[] = dasar.map((grup) => {
    const asli = grup.items.map((item, i) => {
      const u = peta.get(item.href);
      return {
        item: terapkan(item, u),
        asli: i,
        urutan: u?.urutan ?? null,
      };
    });

    // Butir buatan yang masuk ke grup ini.
    /*
     * Butir buatan = baris `buatan: true` yang tidak ada di kode. Butir yang
     * alamatnya sudah ada di kode tidak ditambahkan dua kali — ia sudah
     * ditangani oleh `terapkan` di atas.
     */
    const alamatDiKode = new Set(
      dasar.flatMap((g) => g.items.map((i) => i.href)),
    );
    const buatan = ubahan
      .filter((u) => u.buatan && u.tampil && u.grup === grup.id)
      .filter((u) => !alamatDiKode.has(u.href))
      .map((u) => ({
        item: {
          href: u.href,
          label: u.judul?.trim() || u.href,
          desc: u.keterangan?.trim() || "",
          icon: (u.ikon ?? "kitab") as IconName,
        } satisfies NavItem,
        asli: Number.MAX_SAFE_INTEGER,
        urutan: u.urutan ?? null,
      }));

    const urut = [...asli, ...buatan].sort((a, b) => {
      if (a.urutan !== null && b.urutan !== null) return a.urutan - b.urutan;
      if (a.urutan !== null) return -1;
      if (b.urutan !== null) return 1;
      return a.asli - b.asli;
    });

    const tampil = urut
      .filter((x) => peta.get(x.item.href)?.tampil !== false)
      .map((x) => x.item);

    return { ...grup, items: tampil };
  });

  // Butir buatan yang menyebut grup yang tidak ada tidak dibuang diam-diam:
  // ia tetap disimpan di `ops_menu` dan dilaporkan dashboard sebagai salah
  // konfigurasi. Di sini ia sekadar tidak ditampilkan.
  void idGrup;

  return hasil.filter((g) => g.items.length > 0);
}

function terapkan(item: NavItem, u: UbahanMenu | undefined): NavItem {
  if (!u) return item;
  return {
    ...item,
    label: u.judul?.trim() || item.label,
    desc: u.keterangan?.trim() || item.desc,
    icon: (u.ikon as IconName | undefined) ?? item.icon,
  };
}

/**
 * Butir buatan yang menunjuk rute tidak ada — untuk dilaporkan di dashboard.
 *
 * Tidak ada yang disembunyikan: bila tautan mati mungkin terjadi, daftarnya
 * harus dapat dilihat orang yang dapat memperbaikinya.
 */
export function tautanBermasalah(
  ubahan: readonly UbahanMenu[],
): readonly { href: string; judul: string; ada: boolean }[] {
  return ubahan
    .filter((u) => u.buatan)
    .map((u) => ({
      href: u.href,
      judul: u.judul?.trim() || u.href,
      ada: ruteAda(u.href),
    }));
}

/** Label menu yang dipakai bilah bawah ponsel, dengan ubahan diterapkan. */
export function navUtama(
  ubahan: readonly UbahanMenu[],
  utama: readonly {
    href: string;
    label: string;
    icon: IconName;
    exact: boolean;
    center?: boolean;
  }[],
) {
  /*
   * Seluruh ubahan ikut dipetakan — termasuk yang `tampil: false`. Kalau
   * hanya yang tampil yang dipetakan, penyembunyian tidak pernah sampai ke
   * sini: `peta.get(href)` mengembalikan undefined, dan butirnya lolos.
   */
  const peta = new Map(ubahan.map((u) => [u.href, u]));
  return utama
    .filter((t) => peta.get(t.href)?.tampil !== false)
    .map((t) => ({ ...t, label: peta.get(t.href)?.judul?.trim() || t.label }));
}

/** Jumlah menu untuk lencana — tidak terpengaruh ubahan; angkanya dari korpus. */
export type { NavCounts };
