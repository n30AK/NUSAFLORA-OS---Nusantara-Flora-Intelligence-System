import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import data from "../../../public/data/interaksi.json";

/*
 * Pemeriksa interaksi di situs publik dijalankan di peramban, terpisah dari
 * mesin di `interaction-service.ts`. Konsekuensinya ia dapat menyimpang —
 * dan pernah menyimpang.
 *
 * ── BUG YANG PERNAH TERJADI ───────────────────────────────────────────────
 * Versi pertama mengambil aturan TERAKHIR yang cocok, bukan yang TERBURUK.
 * Temulawak + warfarin punya aturan MERAH ("efek antiplatelet menambah risiko
 * perdarahan"), tetapi aturan HIJAU-nya (metformin) dievaluasi belakangan dan
 * menang. Alat itu menampilkan HIJAU untuk kombinasi yang bisa menyebabkan
 * perdarahan.
 *
 * Uji ini meniru logika peramban dan memaku hasil untuk kasus berisiko tinggi.
 */

type Level = "MERAH" | "KUNING" | "HIJAU" | "TIDAK_DIKETAHUI";
const URUT: Record<Level, number> = {
  MERAH: 3,
  KUNING: 2,
  HIJAU: 1,
  TIDAK_DIKETAHUI: 0,
};

const NOISE = new Set([
  "obat",
  "dari",
  "yang",
  "dan",
  "untuk",
  "saya",
  "sedang",
  "minum",
  "dengan",
  "atau",
  "the",
  "and",
  "for",
  "suntik",
  "tablet",
  "kapsul",
]);

/** Salinan peta ejaan di public/pwa/interaksi.js. */
const EJAAN = new Map([
  ["parasetamol", "paracetamol"],
  ["asetaminofen", "paracetamol"],
  ["asam asetilsalisilat", "aspirin"],
  ["warfarina", "warfarin"],
  ["amlodipina", "amlodipin"],
  ["metformina", "metformin"],
  ["klopidogrel", "clopidogrel"],
  ["isoniazida", "isoniazid"],
  ["simvastatina", "simvastatin"],
  ["kaptopril", "captopril"],
]);

function normal(s: string): string {
  let t = ` ${s.toLowerCase()} `;
  for (const [varian, baku] of EJAAN) t = t.split(varian).join(baku);
  return t;
}

function tokens(s: string): string[] {
  return normal(s)
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .map((t) => t.trim())
    .filter((t) => t.length > 2 && !NOISE.has(t));
}

/** Salinan `cocok()` di public/pwa/interaksi.js. */
function cocok(aturan: { with: string[] }, obat: string): boolean {
  const jerami = normal(obat);
  const t = tokens(obat);
  return aturan.with.some((kata) => {
    const k = kata.toLowerCase().trim();
    if (!k) return false;
    if (jerami.includes(` ${k} `) || jerami.includes(k)) return true;
    return k.split(/\s+/).some((kt) => kt.length > 3 && t.includes(kt));
  });
}

/** Salinan `nilai()` di public/pwa/interaksi.js. */
function nilai(obat: string): { nama: string; tingkat: Level }[] {
  const hasil: { nama: string; tingkat: Level }[] = [];
  for (const f of data.flora) {
    const kena = f.aturan.filter((a) => cocok(a as { with: string[] }, obat));
    const tingkat: Level | null = f.toksik
      ? "MERAH"
      : kena.length
        ? kena.reduce<Level>(
            (tb, a) =>
              URUT[a.level as Level] > URUT[tb] ? (a.level as Level) : tb,
            "HIJAU",
          )
        : null;
    if (tingkat) hasil.push({ nama: f.nama, tingkat });
  }
  return hasil;
}

function cari(obat: string, nama: string): Level | undefined {
  return nilai(obat).find((x) => x.nama === nama)?.tingkat;
}

describe("pemeriksa interaksi situs publik", () => {
  it("mengambil tingkat TERBURUK, bukan yang terakhir cocok", () => {
    /* Bug asli: Temulawak + warfarin tampil HIJAU padahal aturannya MERAH. */
    expect(cari("warfarin", "Temulawak")).toBe("MERAH");
  });

  it("pasangan berisiko tinggi tidak pernah turun ke HIJAU", () => {
    expect(cari("warfarin", "Kelor")).toBe("KUNING");
    expect(cari("warfarin", "Sirih")).toBe("KUNING");
    expect(cari("amlodipin", "Kelor")).toBe("KUNING");
    expect(cari("warfarin", "Temulawak")).toBe("MERAH");
  });

  it("tanaman beracun selalu MERAH, apa pun obatnya", () => {
    for (const nama of [
      "Kecubung",
      "Jarak Pagar",
      "Pule",
      "Tembakau",
      "Mahkota Dewa",
    ]) {
      expect(cari("parasetamol", nama), nama).toBe("MERAH");
      expect(cari("amlodipin", nama), nama).toBe("MERAH");
    }
  });

  it("ejaan Indonesia dikenali sama seperti ejaan farmakope", () => {
    /*
     * Aturan ditulis "paracetamol"; orang Indonesia mengetik "parasetamol".
     * Sebelum ada lapisan ejaan, input yang BENAR secara bahasa tidak cocok
     * dengan apa pun — dan alat ini menjawab "tidak dikenali" untuk obat
     * yang paling sering diminum.
     */
    expect(cari("parasetamol", "Temulawak")).toBe("KUNING");
    expect(cari("parasetamol", "Kopi Arabika")).toBe("HIJAU");
    expect(cari("parasetamol", "Temulawak")).toBe(
      cari("paracetamol", "Temulawak"),
    );
    expect(cari("amlodipina", "Kelor")).toBe(cari("amlodipin", "Kelor"));
  });

  it("obat asing hanya memunculkan tanaman beracun, bukan 'aman'", () => {
    const asing = nilai("zzzxx");
    expect(asing.every((x) => x.tingkat === "MERAH")).toBe(true);
    /* Lima tanaman beracun, dan hanya itu. */
    expect(asing.length).toBe(5);
  });

  it("obat yang tidak dikenali menghasilkan kosong, bukan 'aman'", () => {
    /* Nama ngawur tidak boleh memunculkan tanaman berlabel HIJAU "aman". */
    const asing = nilai("zzzqqqxx");
    const hijau = asing.filter((x) => x.tingkat === "HIJAU");
    expect(hijau).toEqual([]);
  });

  it("halaman dan aset interaksi benar-benar dibangun", async () => {
    const html = await readFile("docs/interaksi/index.html", "utf8");
    expect(html).toContain('id="obat"');
    expect(html).toContain('id="periksa"');
    expect(html).toContain("pwa/interaksi.js");
    expect(html).toContain("tidak ada yang dikirim ke server");

    const js = await readFile("docs/pwa/interaksi.js", "utf8");
    expect(js).toContain("interaksi.json");
    /* Data harus dibaca dari berkas lokal, bukan API yang tidak ada. */
    expect(js).not.toContain("/api/");
  });

  it("data interaksi memuat semua flora yang beraturan", () => {
    expect(data.flora.length).toBe(25);
    const beraturan = data.flora.filter((f) => f.aturan.length > 0);
    expect(beraturan.length).toBeGreaterThanOrEqual(15);
    const total = data.flora.reduce((n, f) => n + f.aturan.length, 0);
    expect(total).toBeGreaterThanOrEqual(30);
  });
});
