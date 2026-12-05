import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { NAV_GROUPS } from "@/lib/nav";
import {
  RUTE_APLIKASI,
  naikkanNav,
  navUtama,
  ruteAda,
  tautanBermasalah,
  type UbahanMenu,
} from "./nav-hidup";

/**
 * NUSAFLORA OS — uji menu hidup (CMS dari dashboard).
 *
 * Dua hal yang dijaga di sini:
 *   1. UBAHAN tidak boleh menghilangkan menu. Basis data yang diam atau
 *      rusak berarti susunan dari kode, bukan menu kosong.
 *   2. `RUTE_APLIKASI` tidak boleh menyimpang dari kenyataan. Daftar itu
 *      ditulis tangan (karena harus ikut ke peramban), sehingga ia dapat
 *      tertinggal saat halaman baru dibuat — dan itu membuat menu sah
 *      dilaporkan sebagai tautan mati.
 */

const ubah = (u: Partial<UbahanMenu> & { href: string }): UbahanMenu => ({
  href: u.href,
  grup: u.grup ?? null,
  judul: u.judul ?? null,
  keterangan: u.keterangan ?? null,
  ikon: u.ikon ?? null,
  urutan: u.urutan ?? null,
  tampil: u.tampil ?? true,
  buatan: u.buatan ?? false,
});

describe("tanpa ubahan, menu sama dengan kode", () => {
  it("mengembalikan susunan asli apa adanya", () => {
    const hasil = naikkanNav([]);
    expect(hasil.map((g) => g.items.map((i) => i.href))).toEqual(
      NAV_GROUPS.map((g) => g.items.map((i) => i.href)),
    );
  });
});

describe("menyembunyikan menu", () => {
  it("mengeluarkan butir dari navigasi", () => {
    const hasil = naikkanNav([ubah({ href: "/toko", tampil: false })]);
    const semua = hasil.flatMap((g) => g.items.map((i) => i.href));
    expect(semua).not.toContain("/toko");
    // Yang lain tidak ikut hilang.
    expect(semua).toContain("/kitab");
  });

  it("membuang kelompok yang seluruh butirnya disembunyikan", () => {
    const grup = NAV_GROUPS.find((g) => g.items.length === 1);
    if (!grup) return;
    const hasil = naikkanNav(
      grup.items.map((i) => ubah({ href: i.href, tampil: false })),
    );
    expect(hasil.map((g) => g.id)).not.toContain(grup.id);
  });
});

describe("mengubah judul dan urutan", () => {
  it("mengganti judul tanpa menyentuh alamat", () => {
    const hasil = naikkanNav([ubah({ href: "/kitab", judul: "Kitab Baru" })]);
    const item = hasil.flatMap((g) => g.items).find((i) => i.href === "/kitab");
    expect(item?.label).toBe("Kitab Baru");
  });

  it("judul kosong tidak mengosongkan menu", () => {
    // `trim()` kosong berarti "tidak diisi", bukan "hapus judulnya".
    const hasil = naikkanNav([ubah({ href: "/kitab", judul: "   " })]);
    const item = hasil.flatMap((g) => g.items).find((i) => i.href === "/kitab");
    expect(item?.label).toBe("Kitab Obat");
  });

  it("butir berurutan naik ke atas, sisanya tetap", () => {
    const hasil = naikkanNav([ubah({ href: "/toko", urutan: -100 })]);
    const grupToko = hasil.find((g) => g.items.some((i) => i.href === "/toko"));
    expect(grupToko?.items[0]?.href).toBe("/toko");
  });
});

describe("menambah menu buatan", () => {
  it("menambahkan butir baru ke kelompok yang disebut", () => {
    const hasil = naikkanNav([
      ubah({
        href: "/luring",
        judul: "Mode Luring",
        grup: "rujukan",
        buatan: true,
      }),
    ]);
    const grup = hasil.find((g) => g.id === "rujukan");
    expect(grup?.items.some((i) => i.href === "/luring")).toBe(true);
  });

  it("butir buatan yang disembunyikan tidak tampil", () => {
    const hasil = naikkanNav([
      ubah({ href: "/media", grup: "rujukan", buatan: true, tampil: false }),
    ]);
    const semua = hasil.flatMap((g) => g.items.map((i) => i.href));
    expect(semua).not.toContain("/media");
  });

  it("menyebut tautan yang menunjuk halaman tidak ada", () => {
    const b = tautanBermasalah([
      ubah({ href: "/tidak-ada", judul: "Hantu", buatan: true }),
      ubah({ href: "/kitab", buatan: true }),
    ]);
    expect(b.find((x) => x.href === "/tidak-ada")?.ada).toBe(false);
    expect(b.find((x) => x.href === "/kitab")?.ada).toBe(true);
  });
});

describe("rute yang benar-benar ada", () => {
  it("setiap menu di kode termasuk rute yang ada", () => {
    for (const g of NAV_GROUPS) {
      for (const i of g.items) {
        expect(ruteAda(i.href), `${i.href} tidak ada di RUTE_APLIKASI`).toBe(
          true,
        );
      }
    }
  });

  it("setiap rute di daftar benar-benar punya halaman", () => {
    /*
     * Ini yang menjaga daftar tetap jujur. Tanpa uji ini, daftar akan
     * tertinggal setiap kali halaman baru dibuat, dan menu yang sah akan
     * dilaporkan sebagai tautan mati — kegagalan yang sunyi dan membingungkan.
     */
    for (const href of RUTE_APLIKASI) {
      const jalur =
        href === "/" ? "src/app/page.tsx" : `src/app${href}/page.tsx`;
      expect(existsSync(jalur), `${href} → ${jalur} tidak ada`).toBe(true);
    }
  });

  it("menolak alamat yang bukan jalur internal", () => {
    expect(ruteAda("https://contoh.id")).toBe(false);
    expect(ruteAda("//jahat.id")).toBe(false);
    expect(ruteAda("kitab")).toBe(false);
  });
});

describe("bilah bawah ponsel", () => {
  const utama = [
    { href: "/", label: "Beranda", icon: "beranda" as const, exact: true },
    { href: "/kitab", label: "Kitab", icon: "kitab" as const, exact: false },
  ];

  it("menerapkan judul dan penyembunyian", () => {
    const hasil = navUtama(
      [
        ubah({ href: "/kitab", judul: "Pustaka" }),
        ubah({ href: "/", tampil: false }),
      ],
      utama,
    );
    expect(hasil.map((t) => t.label)).toEqual(["Pustaka"]);
  });
});
