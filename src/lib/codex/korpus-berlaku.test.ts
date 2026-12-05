import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { getAllFlora, getFlora, korpusBerlaku, pasangKorpus } from "./index";
import { FLORA, FLORA_BY_ID } from "./flora";

/**
 * NUSAFLORA OS — korpus yang BERLAKU.
 *
 * ── APA YANG DIJAGA ───────────────────────────────────────────────────────
 * `getAllFlora()` dan `getFlora()` dipanggil di puluhan tempat secara sinkron.
 * Supaya suntingan dashboard sampai ke semua tempat itu tanpa mengubah
 * bentuknya menjadi `await`, keduanya membaca salinan yang dipasang sekali
 * per permintaan oleh tata letak.
 *
 * Ada dua kegagalan yang mungkin, dan keduanya senyap:
 *
 *   1. Salinan tidak pernah dipasang → dashboard menyunting, tidak ada yang
 *      berubah, tidak ada galat. Uji ini memastikan bawaannya korpus kode
 *      dan bahwa pemasangan benar-benar berpengaruh.
 *   2. Salinan dipasang sekali dan bocor ke permintaan lain → pengguna A
 *      melihat suntingan yang belum disetujui, atau data uji terbawa ke
 *      produksi. Uji ini memastikan pemasangan dapat dikembalikan.
 */

afterEach(() => {
  /* Kembalikan ke korpus kode supaya uji lain tidak mewarisi suntingan. */
  pasangKorpus(FLORA);
});

describe("bawaan: korpus kode", () => {
  it("sebelum dipasang, pembaca mendapat korpus kode", () => {
    expect(korpusBerlaku()).toBe(FLORA);
    expect(getAllFlora()).toBe(FLORA);
  });

  it("getFlora mengembalikan entri yang sama dengan peta kode", () => {
    for (const f of FLORA) {
      expect(getFlora(f.id)).toBe(FLORA_BY_ID[f.id]);
    }
  });
});

describe("pemasangan: suntingan berlaku untuk pembaca sinkron", () => {
  const id = FLORA[0]!.id;
  const asli = FLORA_BY_ID[id]!;

  it("nilai tersunting terlihat lewat getFlora", () => {
    pasangKorpus(
      FLORA.map((f) =>
        f.id === id ? { ...f, commonName: "Nama dari Dashboard" } : f,
      ),
    );
    expect(getFlora(id)?.commonName).toBe("Nama dari Dashboard");
  });

  it("entri lain tidak ikut berubah", () => {
    const lain = FLORA[1]!;
    pasangKorpus(FLORA.map((f) => (f.id === id ? { ...f, habitat: "X" } : f)));
    expect(getFlora(lain.id)).toBe(FLORA_BY_ID[lain.id]);
  });

  it("jumlah spesies tidak berubah — suntingan tidak menambah/menghapus", () => {
    pasangKorpus(FLORA.map((f) => ({ ...f, doseNote: "uji" })));
    expect(getAllFlora()).toHaveLength(FLORA.length);
  });

  it("dapat dikembalikan ke korpus kode", () => {
    pasangKorpus(FLORA.map((f) => ({ ...f, commonName: "Sementara" })));
    pasangKorpus(FLORA);
    expect(getFlora(id)?.commonName).toBe(asli.commonName);
  });

  it("bidang yang tidak ada di korpus tidak hilang", () => {
    /* `dariBaris` di korpus.ts menyalin `...dasar` lebih dulu; uji ini
       memastikan pemasangan tidak memperkenalkan jalur yang membuang bidang. */
    pasangKorpus(FLORA.map((f) => ({ ...f, commonName: "Baru" })));
    const f = getFlora(id)!;
    expect(f.citationIds).toEqual(asli.citationIds);
    expect(f.verified).toBe(asli.verified);
    expect(f.kingdoms).toEqual(asli.kingdoms);
  });
});

describe("tata letak: pemasang benar-benar dipanggil", () => {
  /*
   * Uji ini membaca berkas, bukan menjalankan Next — karena kegagalan yang
   * dijaga di sini adalah PENGHAPUSAN: kalau seseorang menghapus dua baris di
   * tata letak, seluruh lapisan suntingan menjadi tidak berguna tanpa satu
   * pun tes lain gagal.
   */
  const layout = readFileSync("src/app/layout.tsx", "utf8");

  it("memuat korpus dan memasangnya", () => {
    expect(layout).toContain("bacaKorpus(");
    expect(layout).toContain("pasangKorpus(korpus.flora)");
  });

  it("pemasangan terjadi sebelum halaman dirender", () => {
    const iPasang = layout.indexOf("pasangKorpus(korpus.flora)");
    const iReturn = layout.indexOf("return (");
    expect(iPasang).toBeGreaterThan(-1);
    expect(iReturn).toBeGreaterThan(-1);
    expect(iPasang).toBeLessThan(iReturn);
  });
});

describe("halaman yang diprarender disegarkan setelah suntingan", () => {
  const rute = readFileSync("src/app/api/ops/korpus/route.ts", "utf8");
  const daftar = readFileSync("src/lib/ops/halaman-korpus.ts", "utf8");

  it("rute memanggil segarkanHalamanKorpus saat ada bidang berubah", () => {
    expect(rute).toContain("segarkanHalamanKorpus(id)");
    expect(rute).toMatch(/bidangDiubah\.length > 0/);
  });

  it("daftar mencakup halaman detail yang memakai generateStaticParams", () => {
    for (const p of ["/kitab", "/spesies", "/budidaya"]) {
      expect(daftar).toContain(`"${p}"`);
    }
    expect(daftar).toContain("/kitab/");
    expect(daftar).toContain("/spesies/");
    expect(daftar).toContain("/budidaya/");
  });

  it("judul /spesies menyebut jumlah dari korpus, bukan angka yang diketik", () => {
    const hal = readFileSync("src/app/spesies/page.tsx", "utf8");
    expect(hal).toContain("${FLORA.length} Tumbuhan Obat");
    expect(hal).not.toMatch(/19 Tumbuhan Obat/);
  });
});
