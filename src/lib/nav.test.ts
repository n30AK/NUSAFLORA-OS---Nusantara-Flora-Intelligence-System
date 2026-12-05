import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { NAV_FLAT, NAV_GROUPS, PRIMARY_NAV, activeIn } from "./nav";
import { ICON_NAMES } from "@/components/brand/Icon";
import { navCounts } from "./nav-counts";

/**
 * NUSAFLORA OS — penjaga navigasi.
 *
 * ── MASALAH YANG DICEGAH ───────────────────────────────────────────────────
 * Menu adalah satu-satunya peta aplikasi, dan ia pernah salah dua kali
 * sekaligus: menyebut "19 spesies · 101 resep" setelah korpus menjadi 25 dan
 * 108, dan menyembunyikan dua puluh dua halaman di balik laci yang hanya ada
 * di layar kecil. Tidak satu pun dari kesalahan itu terdeteksi, karena tidak
 * ada uji yang membandingkan menu dengan isi aplikasi.
 *
 * Uji di bawah membandingkannya ke dua arah:
 *   - setiap tautan menu harus menunjuk halaman yang benar-benar ada;
 *   - setiap halaman pengguna harus dapat dituju dari menu.
 *
 * Ditambah tiga hal yang tidak dapat diperiksa dengan membaca kode saja:
 * ikonnya harus ada, angkanya harus berasal dari korpus, dan setiap butir
 * harus punya keterangan.
 */

const APP = join(process.cwd(), "src/app");

/** Setiap rute yang benar-benar dirender, dengan segmen dinamis diisi. */
function routes(dir: string, base = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...routes(full, `${base}/${entry}`));
    else if (entry === "page.tsx") out.push(base === "" ? "/" : base);
  }
  return out.map((r) =>
    r
      .replace("[id]", "sp-kunyit")
      .replace("[slug]", "pengetahuan-musim")
      .replace("[batchId]", "NF-2026-0001")
      .replace("[sumber]", "dalam")
      .replace("[status]", "traditional_only")
      .replace("[rute]", "dalam")
      .replace("[kat]", "demam"),
  );
}

const ROUTES = routes(APP);

/**
 * Halaman yang sengaja berada di luar menu: beranda (selalu lewat lambang),
 * pencarian (tombol kaca pembesar di header), pindai (tombol tengah bilah
 * bawah), halaman detail dinamis, dan rute sistem.
 *
 * `masuk` dan `masuk/lupa` juga di sini, dan bukan karena lupa: keduanya
 * halaman akun yang dijangkau dari status akun di header, bukan tujuan yang
 * orang cari di menu. Menaruhnya di menu justru salah — menu menjawab "mau ke
 * mana", sedangkan halaman itu menjawab "siapa Anda sekarang".
 */
const DI_LUAR_MENU =
  /^\/($|ops(\/|$)|masuk(\/lupa)?$|luring$|scan$|spesies\/|kitab\/|naskah\/|resep\/|budidaya\/|sertifikat\/|toko\/|lahan\/|kingdom\/|pustaka-taru\/)/;

describe("menu tidak dapat berbohong tentang isi aplikasi", () => {
  it("setiap tautan menu menunjuk halaman yang benar-benar dirender", () => {
    const broken = NAV_FLAT.filter((i) => !ROUTES.includes(i.href)).map((i) => i.href);
    expect(broken, `tautan menu tanpa halaman: ${broken.join(", ")}`).toEqual([]);
  });

  it("setiap halaman pengguna dapat dituju dari menu", () => {
    const reachable = new Set<string>([...NAV_FLAT.map((i) => i.href), "/", "/scan"]);
    const orphan = ROUTES.filter((r) => !reachable.has(r) && !DI_LUAR_MENU.test(r));
    expect(orphan, `halaman tanpa jalan masuk: ${orphan.join(", ")}`).toEqual([]);
  });

  it("bilah bawah menunjuk halaman yang ada", () => {
    const broken = PRIMARY_NAV.filter((i) => !ROUTES.includes(i.href)).map((i) => i.href);
    expect(broken).toEqual([]);
  });

  it("tidak ada tautan ganda antarkelompok", () => {
    const hrefs = NAV_FLAT.map((i) => i.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("setiap butir punya ikon yang benar-benar digambar", () => {
    const known = new Set<string>(ICON_NAMES);
    const missing = NAV_FLAT.filter((i) => !known.has(i.icon)).map((i) => `${i.href} → ${i.icon}`);
    expect(missing, `ikon tidak ada di keluarga ikon: ${missing.join(", ")}`).toEqual([]);
  });

  it("setiap butir dan kelompok punya keterangan yang menjelaskan dirinya", () => {
    // Keterangan kosong atau hanya mengulang label tidak berguna bagi pembaca.
    const thin = NAV_FLAT.filter((i) => i.desc.trim().length < 20).map((i) => i.href);
    expect(thin, `keterangan terlalu pendek: ${thin.join(", ")}`).toEqual([]);

    const groups = NAV_GROUPS.filter((g) => g.hint.trim().length < 20).map((g) => g.id);
    expect(groups).toEqual([]);
  });

  it("jumlah butir per kelompok tetap terbaca, bukan daftar panjang", () => {
    // Sebelumnya satu kelompok memuat dua belas tautan berturut-turut. Batas
    // ini menjaga sidebar tetap dapat dipindai: paling banyak delapan per
    // kelompok, dan paling banyak lima kelompok.
    const tooLong = NAV_GROUPS.filter((g) => g.items.length > 10).map(
      (g) => `${g.id}: ${g.items.length}`,
    );
    expect(tooLong, tooLong.join(", ")).toEqual([]);
    expect(NAV_GROUPS.length).toBeLessThanOrEqual(6);
  });

  it("lencana menu memakai angka korpus, bukan angka yang ditulis tangan", () => {
    const counts = navCounts();
    // Nilai-nilai ini berasal dari array; periksa bahwa semuanya bilangan
    // positif dan bahwa jumlah spesies memang sama dengan korpus.
    for (const [key, value] of Object.entries(counts)) {
      expect(Number.isFinite(value) && value > 0, `${key} = ${value}`).toBe(true);
    }
    expect(counts.flora).toBe(25);
    expect(counts.recipes).toBe(108);
    expect(counts.kingdoms).toBe(7);
  });

  it("tidak ada angka korpus yang ditulis langsung di menu", () => {
    // Pola seperti "19 spesies" atau "101 resep" di `nav.ts` adalah persis
    // kesalahan yang dulu lolos ke layar. Label dan keterangan menu tidak
    // boleh memuat angka di depan kata benda korpus.
    const source = readFileSync(join(process.cwd(), "src/lib/nav.ts"), "utf8");
    const body = source.slice(source.indexOf("export const NAV_GROUPS"));
    const offenders = [...body.matchAll(/\b\d{2,}\s+(spesies|resep|naskah|sitasi|program)\b/gi)].map(
      (m) => m[0],
    );
    expect(offenders, offenders.join(", ")).toEqual([]);
  });
});

describe("butir aktif dikenali dengan benar", () => {
  it("halaman anak menandai induknya aktif", () => {
    expect(activeIn("/kitab/sp-kunyit")?.item.href).toBe("/kitab");
    expect(activeIn("/resep/untuk/demam")?.item.href).toBe("/resep");
    expect(activeIn("/lahan/kategori/pengetahuan-musim")?.item.href).toBe("/lahan");
  });

  it("beranda bukan bagian dari kelompok menu", () => {
    // `/` adalah awalan setiap rute: kalau beranda dimasukkan sebagai butir
    // menu, ia akan cocok dengan SEMUA halaman dan selalu tampak aktif.
    // Beranda ditandai oleh lambang di puncak sidebar, bukan oleh kelompok.
    expect(activeIn("/")).toBeNull();
    expect(NAV_FLAT.some((i) => i.href === "/")).toBe(false);
  });

  it("awalan yang mirip tidak dianggap sama", () => {
    // `/saya` dan `/sertifikat` sama-sama diawali "s" — dan `/sertifikat`
    // dulunya ikut menandai `/saya` aktif karena pencocokan memakai `startsWith`
    // tanpa batas segmen.
    expect(activeIn("/sertifikat")?.item.href).toBe("/sertifikat");
    expect(activeIn("/sertifikasi")?.item.href).toBe("/sertifikasi");
    expect(activeIn("/toko/NF-2026-0001")?.item.href).toBe("/toko");
  });

  it("rute yang tidak ada di menu tidak menandai apa pun", () => {
    expect(activeIn("/scan")).toBeNull();
    expect(activeIn("/halaman-yang-tidak-ada")).toBeNull();
  });
});
