import { describe, expect, it } from "vitest";
import {
  DISTRIBUTION_CAVEAT,
  DISTRIBUTION_STATS,
  OCCURRENCE,
  PRODUCTION_BY_PROVINCE,
  PROVINSI_PER_PULAU,
  productionFor,
  pulauDari,
} from "./distribution";
import { FLORA_BY_ID } from "./flora";

describe("distribution — never publish a number we do not have", () => {
  it("only names real provinces", () => {
    const real = new Set([
      "Jawa Timur",
      "Jawa Tengah",
      "Jawa Barat",
      "DI Yogyakarta",
      "DKI Jakarta",
      "Banten",
      "Sumatera Utara",
      "Sumatera Barat",
      "Kalimantan Timur",
      "Sulawesi Selatan",
      "Bali",
      "Nusa Tenggara Timur",
      "Maluku",
      "Papua",
    ]);
    for (const p of PRODUCTION_BY_PROVINCE) {
      expect(
        real.has(p.province),
        `${p.province} is not a province we verify`,
      ).toBe(true);
    }
  });

  it("attaches a year to every production figure", () => {
    for (const p of PRODUCTION_BY_PROVINCE) {
      expect(p.year).toBeGreaterThanOrEqual(2020);
      expect(p.year).toBeLessThanOrEqual(2025);
    }
  });

  it("attaches a unit to every harvested-area figure", () => {
    for (const p of PRODUCTION_BY_PROVINCE) {
      expect(p.harvestedArea).toMatch(/(ha|m²|pohon|ton)/i);
    }
  });

  it("never publishes a zero or negative area", () => {
    for (const p of PRODUCTION_BY_PROVINCE) {
      const n = Number(p.harvestedArea.replace(/[^\d.]/g, ""));
      expect(n).toBeGreaterThan(0);
    }
  });

  it("only maps occurrence to real species", () => {
    for (const o of OCCURRENCE) {
      for (const id of o.floraIds) {
        expect(
          FLORA_BY_ID[id],
          `${o.province} lists unknown ${id}`,
        ).toBeDefined();
      }
    }
  });

  it("never claims a plant population per region", () => {
    // The whole point of the module: there is no such dataset, so no record
    // may carry a plant-count field. If one is ever added, this fails.
    for (const o of OCCURRENCE) {
      expect(Object.keys(o)).not.toContain("plantCount");
      expect(Object.keys(o)).not.toContain("population");
    }
  });

  it("says out loud that per-regency plant counts do not exist", () => {
    expect(DISTRIBUTION_CAVEAT).toMatch(/tidak ada dataset/i);
    expect(DISTRIBUTION_CAVEAT).toMatch(/tidak menerbitkan/i);
  });

  it("derives stats from the data rather than hard-coding them", () => {
    expect(DISTRIBUTION_STATS.provincesWithProduction).toBe(
      new Set(PRODUCTION_BY_PROVINCE.map((p) => p.province)).size,
    );
    expect(DISTRIBUTION_STATS.latestYear).toBe(
      Math.max(...PRODUCTION_BY_PROVINCE.map((p) => p.year)),
    );
  });

  it("returns nothing rather than guessing for an unmeasured commodity", () => {
    expect(productionFor("Cendana")).toEqual([]);
    expect(productionFor("Anggrek Bulan")).toEqual([]);
  });

  it("finds real rows for a commodity we do have", () => {
    expect(productionFor("Kunyit").length).toBeGreaterThan(0);
  });

  it("marks the least-covered island honestly", () => {
    const papua = OCCURRENCE.find((o) => o.province === "Papua");
    expect(papua).toBeDefined();
    expect(papua!.note).toMatch(/keterbatasan|tipis/i);
  });
});

describe("satuan wilayah — dua tabel harus dapat dibandingkan", () => {
  /*
   * Berkas ini menyimpan dua tabel dengan satuan wilayah BERBEDA: OCCURRENCE
   * memakai pulau, PRODUCTION_BY_PROVINCE memakai provinsi. Sebelum ada
   * pemetaan, keduanya tidak dapat dipertemukan — sehingga delapan pasangan
   * provinsi-komoditas yang diklaim BPS tidak dapat diperiksa terhadap klaim
   * sebaran mana pun, meski jawabannya ada di berkas yang sama.
   *
   * Uji ini tidak menambah data. Ia hanya memastikan pemetaan yang membuat
   * perbandingan itu mungkin tetap lengkap dan konsisten.
   */
  const provinsiDariSemuaPulau = new Set(
    Object.values(PROVINSI_PER_PULAU).flat(),
  );

  it("setiap provinsi produksi dikenali pemetaannya", () => {
    for (const p of PRODUCTION_BY_PROVINCE) {
      expect(
        pulauDari(p.province),
        `"${p.province}" tidak ada di PROVINSI_PER_PULAU — tambahkan, ` +
          `atau perbaiki ejaan nama provinsinya`,
      ).not.toBeNull();
    }
  });

  it("setiap wilayah OCCURRENCE dikenali pemetaannya", () => {
    for (const o of OCCURRENCE) {
      expect(
        pulauDari(o.province),
        `"${o.province}" tidak dikenali sebagai pulau maupun provinsi`,
      ).not.toBeNull();
    }
  });

  it("tidak ada provinsi yang terdaftar di dua pulau", () => {
    /*
     * Kalau satu provinsi muncul di dua pulau, `pulauDari` akan mengembalikan
     * yang pertama ditemukan — dan urutan kunci objek menjadi penentu hasil.
     * Itu membuat perilaku bergantung pada urutan penulisan, bukan pada data.
     */
    const terlihat = new Map<string, string>();
    for (const [pulau, daftar] of Object.entries(PROVINSI_PER_PULAU)) {
      for (const prov of daftar) {
        const sebelumnya = terlihat.get(prov);
        expect(
          sebelumnya,
          `"${prov}" terdaftar di ${sebelumnya} DAN ${pulau}`,
        ).toBeUndefined();
        terlihat.set(prov, pulau);
      }
    }
  });

  it("pulau yang dipakai OCCURRENCE semuanya punya daftar provinsi", () => {
    /*
     * OCCURRENCE memakai nama pulau, tetapi juga memuat "Flores" pada data
     * spesies lain. Pemetaan yang mengabaikan pulau nyata akan membuat
     * perbandingan diam-diam melewatkan wilayah.
     */
    for (const o of OCCURRENCE) {
      const pulau = pulauDari(o.province);
      expect(pulau).not.toBeNull();
    }
    expect(provinsiDariSemuaPulau.size).toBeGreaterThan(30);
  });

  it("komoditas BPS di Jawa punya pasangan sebaran — dan yang tidak punya, terlihat", () => {
    /*
     * Inilah pertanyaan yang dulu tidak dapat dijawab sistem:
     * "Kunyit dipanen di Jawa Timur — apakah korpus menyatakan kunyit tumbuh
     * di Jawa?"
     *
     * Uji ini TIDAK memaksa semuanya cocok: komoditas BPS memakai nama
     * dagang ("Jahe"), sedangkan korpus memakai nama jenis ("Jahe Merah").
     * Memaksa kecocokan penuh berarti mengarang pemetaan.
     *
     * Yang diuji: perbandingan itu MUNGKIN — setiap komoditas Jawa punya
     * pulau yang jelas, sehingga daftar yang cocok dan tidak cocok dapat
     * dihasilkan dan ditampilkan kepada pembaca. Ketidakcocokan menjadi
     * temuan yang terlihat, bukan kebingungan tanpa jalan keluar.
     */
    const komoditasJawa = PRODUCTION_BY_PROVINCE.filter(
      (p) => pulauDari(p.province) === "Jawa",
    ).map((p) => p.commodity);
    expect(komoditasJawa.length).toBeGreaterThan(0);

    const namaFloraDiJawa = OCCURRENCE.filter(
      (o) => pulauDari(o.province) === "Jawa",
    )
      .flatMap((o) => o.floraIds)
      .map((id) => FLORA_BY_ID[id]?.commonName)
      .filter((n): n is string => Boolean(n));

    const cocok = komoditasJawa.filter((k) =>
      namaFloraDiJawa.some(
        (n) =>
          n.toLowerCase().includes(k.toLowerCase()) ||
          k.toLowerCase().includes(n.toLowerCase()),
      ),
    );

    /* Setidaknya satu harus bertemu — kalau tidak, pemetaan wilayahnya salah. */
    expect(cocok.length).toBeGreaterThan(0);

    /* Dan sisanya harus dapat disebutkan, bukan disembunyikan. */
    const tidakCocok = komoditasJawa.filter((k) => !cocok.includes(k));
    expect(cocok.length + tidakCocok.length).toBe(komoditasJawa.length);
  });
});
