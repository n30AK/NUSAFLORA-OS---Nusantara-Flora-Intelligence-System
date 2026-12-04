import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";

/**
 * NUSAFLORA OS — uji pintu masuk dashboard.
 *
 * ── APA YANG PERNAH SALAH, DAN MENGAPA UJI INI ADA ────────────────────────
 * Pemilik aplikasi mengetik kredensial adminnya di halaman masuk **warga**
 * (`/masuk`), berhasil, lalu mendarat di `/saya` — aplikasi biasa — dan
 * menyimpulkan dashboardnya rusak.
 *
 * Ternyata ada dua sebab yang bertumpuk:
 *
 * 1. Dua pintu masuk dengan cookie berbeda (`nf_sesi` vs `nf_ops`) dan tidak
 *    ada satu pun penunjuk di layar. Masuk di pintu warga memang tidak
 *    membuka dashboard.
 *
 * 2. Lebih buruk: `src/app/loading.tsx` di akar membuat SELURUH isi halaman
 *    aplikasi baru dirender di peramban. HTML yang terkirim hanya kerangka +
 *    skeleton, dan halaman masuk dashboard sempat memuat `redirect()` di
 *    dalamnya. Dengan JavaScript lambat atau gagal, yang terlihat benar-benar
 *    halaman kosong.
 *
 * Keduanya sudah diperbaiki. Uji ini menjaga agar tidak kembali.
 */

/** Kode tanpa komentar: beberapa pemeriksaan mencari kata yang justru
 *  DILARANG, dan komentar berkasnya membicarakannya. Yang diperiksa adalah
 *  kode yang benar-benar dijalankan, bukan dokumentasinya. */
const kode = (p: string) =>
  readFileSync(p, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "");

const FORM_WARGA = readFileSync("src/app/masuk/AccountForms.tsx", "utf8");
const HALAMAN_SAYA = readFileSync("src/app/saya/page.tsx", "utf8");
const MASUK_OPS = kode("src/app/ops/masuk/page.tsx");
const FORM_OPS = kode("src/app/ops/masuk/FormMasuk.tsx");
const LAYOUT_OPS = kode("src/app/ops/layout.tsx");

describe("masuk lewat pintu warga dengan akun admin", () => {
  it("memeriksa pintu admin setelah masuk warga berhasil", () => {
    expect(FORM_WARGA).toContain("cobaMasukAdmin");
    expect(FORM_WARGA).toContain('fetch("/api/ops/masuk"');
  });

  it("mengantar ke dashboard, bukan ke /saya", () => {
    const iAdmin = FORM_WARGA.indexOf('router.push("/ops")');
    const iTujuan = FORM_WARGA.indexOf("router.push(tujuan)");
    expect(iAdmin).toBeGreaterThan(-1);
    expect(iTujuan).toBeGreaterThan(-1);
    expect(iAdmin).toBeLessThan(iTujuan);
  });

  it("tidak menampilkan jawaban pintu admin — hanya ya/tidak", () => {
    expect(FORM_WARGA).toMatch(/Promise<boolean>/);
    expect(FORM_WARGA).not.toMatch(/setErrors\([^)]*ops/i);
  });

  it("tidak menulis cookie dashboard sendiri", () => {
    // Kalau formulir warga dapat menetapkan `nf_ops`, gerbang di proxy
    // menjadi tidak berarti.
    expect(FORM_WARGA).not.toMatch(/document\.cookie/);
  });
});

describe("penunjuk di layar", () => {
  it("halaman /saya menyebut dashboard pemantauan", () => {
    expect(HALAMAN_SAYA).toContain('href="/ops/masuk"');
  });

  it("halaman masuk admin menyebut ia khusus pengelola", () => {
    expect(MASUK_OPS).toMatch(/khusus akun pengelola/i);
  });
});

describe("isi halaman dirender di server, bukan hanya di peramban", () => {
  it("tidak ada loading.tsx di akar", () => {
    /*
     * Ini akar masalah "halaman kosong". Satu `loading.tsx` di `app/` memasang
     * Suspense di atas SELURUH aplikasi: setiap halaman menjadi boundary yang
     * isinya baru dikirim menyusul, dan bila ada `redirect()` di dalamnya
     * tidak ada HTML bermakna yang tersisa. Skeleton tetap ada, tetapi
     * diletakkan per-segmen pada halaman yang memang memuat data berat.
     */
    expect(existsSync("src/app/loading.tsx")).toBe(false);
  });

  it("skeleton tetap tersedia di halaman berat", () => {
    for (const p of ["kitab", "spesies", "resep"]) {
      expect(existsSync(`src/app/${p}/loading.tsx`)).toBe(true);
    }
  });

  it("formulir masuk dashboard tidak memakai hook pembaca URL", () => {
    /*
     * `useSearchParams()` memaksa komponen keluar dari render server. Tujuan
     * setelah masuk kini dibaca di Server Component dan dikirim sebagai prop.
     */
    expect(FORM_OPS).not.toContain("useSearchParams");
    expect(FORM_OPS).toContain("{ tujuan }");
    expect(MASUK_OPS).toContain("await searchParams");
    expect(MASUK_OPS).toContain("<FormMasuk tujuan={tujuan} />");
  });

  it("hanya menerima tujuan di dalam /ops", () => {
    // `lanjut` datang dari URL; tanpa pemeriksaan ia menjadi tempat melempar
    // orang ke situs lain setelah masuk.
    expect(MASUK_OPS).toContain('lanjut.startsWith("/ops")');
    expect(MASUK_OPS).toContain('!lanjut.startsWith("//")');
  });
});

describe("gerbang dashboard", () => {
  it("layout /ops tidak membaca cookie", () => {
    /*
     * Membaca `cookies()` di layout membuat seluruh pohon di bawahnya
     * dinamis — dan pernah membuat isi halaman berhenti terkirim. Penjagaan
     * permintaan ada di `src/proxy.ts`; pemeriksaan sesi di tiap halaman.
     */
    expect(LAYOUT_OPS).not.toContain("cookies()");
    expect(LAYOUT_OPS).not.toContain("redirect(");
  });

  it("setiap halaman dashboard memeriksa sesinya sendiri", () => {
    for (const p of [
      "page",
      "agen/page",
      "temuan/page",
      "tindakan/page",
      "peristiwa/page",
    ]) {
      expect(readFileSync(`src/app/ops/${p}.tsx`, "utf8")).toContain(
        "adminSekarang",
      );
    }
  });

  it("dua sesi tetap terpisah", () => {
    const auth = readFileSync("src/lib/ops/auth.ts", "utf8");
    const akun = readFileSync("src/lib/services/account-service.ts", "utf8");
    expect(auth).toContain('COOKIE_ADMIN = "nf_ops"');
    expect(akun).toContain('SESSION_COOKIE = "nf_sesi"');
    expect(akun).not.toMatch(/nf_ops/);
  });
});
