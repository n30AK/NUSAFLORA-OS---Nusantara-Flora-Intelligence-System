import { describe, expect, it } from "vitest";
import {
  AGENTS,
  IDENTITY_CEILING,
  SCAN_DISCLAIMER,
  catalogueStats,
  performScan,
  performScanDetailed,
  rankByObservation,
  resolveHint,
  runAgents,
  scoreCandidate,
} from "./scan-engine";
import { SIGNATURES, SIGNATURE_BY_ID } from "./scan-knowledge";
import { getSpecies, listPublished } from "./species-service";
import { observeLeaf, type LeafObservation, type RgbaImage } from "./vision";

/* ═══════════════════════════════════════════════════════════════════════
 * Citra sintetis
 *
 * Uji harus membuktikan pengenalan bekerja pada gambar yang bentuknya
 * DIKETAHUI, bukan sekadar "tidak error". Karena itu gambar dibuat di sini:
 * latar putih, satu bidang daun dengan bentuk dan warna yang ditentukan.
 * ═══════════════════════════════════════════════════════════════════════ */

interface DrawOpts {
  readonly width?: number;
  readonly height?: number;
  /** Bagian atas dan bawah elips dalam piksel. */
  readonly halfHeight: number;
  readonly halfWidth: number;
  readonly rgb?: [number, number, number];
  /** Amplitudo lekukan tepi (0 = rata). */
  readonly serration?: number;
  /** Gambar tulang daun pucat. */
  readonly veins?: boolean;
  /** Tambahkan bunga di sudut kanan atas. */
  readonly flower?: [number, number, number];
}

function drawLeaf(opts: DrawOpts): RgbaImage {
  const width = opts.width ?? 320;
  const height = opts.height ?? 320;
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  const cx = Math.floor(width / 2);
  const cy = Math.floor(height / 2);
  const [r, g, b] = opts.rgb ?? [30, 90, 45];
  const serration = opts.serration ?? 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const nx = (x - cx) / opts.halfWidth;
      const ny = (y - cy) / opts.halfHeight;
      // Tepi bergerigi: setengah-lebar menyusut bergigi pada sumbu tegak.
      const jag = 1 - serration * Math.abs(((y % 12) / 12) * 2 - 1);
      if (nx * nx + ny * ny <= jag * jag) {
        const i = (y * width + x) * 4;
        let rr = r;
        let gg = g;
        let bb = b;
        if (opts.veins && Math.abs(nx) < 0.05) {
          rr = 138;
          gg = 165;
          bb = 112;
        }
        data[i] = rr;
        data[i + 1] = gg;
        data[i + 2] = bb;
        data[i + 3] = 255;
      }
    }
  }

  if (opts.flower) {
    const [fr, fg, fb] = opts.flower;
    for (let y = 24; y < 56; y += 1) {
      for (let x = width - 64; x < width - 24; x += 1) {
        const i = (y * width + x) * 4;
        data[i] = fr;
        data[i + 1] = fg;
        data[i + 2] = fb;
      }
    }
  }
  return { data, width, height };
}

/** Daun memanjang sempit — mendekati bentuk lanset. */
const LANCE = () => drawLeaf({ halfWidth: 44, halfHeight: 130, rgb: [28, 82, 40], veins: true });
/** Daun lebar hampir bulat — mendekati bulat telur. */
const ROUND = () => drawLeaf({ halfWidth: 108, halfHeight: 118, rgb: [40, 110, 52], veins: true });
/** Daun memanjang dengan tepi bergerigi. */
const SERRATED = () =>
  drawLeaf({ halfWidth: 66, halfHeight: 128, rgb: [44, 118, 56], veins: true, serration: 0.7 });
/** Latar putih kosong: bukan daun. */
const BLANK = () => drawLeaf({ halfWidth: 1, halfHeight: 1 });

describe("observeLeaf — mengukur, bukan menebak", () => {
  it("membedakan daun memanjang dari daun lebar", () => {
    const lance = observeLeaf(LANCE());
    const round = observeLeaf(ROUND());
    expect(lance.aspect).toBeGreaterThan(round.aspect);
    expect(lance.shape).toBe("lanceolate");
    expect(round.shape).not.toBe("lanceolate");
    // Bidang elips yang penuh: bentuknya boleh dipercaya.
    expect(lance.shapeCertain || round.shapeCertain).toBe(true);
  });

  it("melihat tepi bergerigi pada gambar bergelombang", () => {
    const smooth = observeLeaf(ROUND());
    const serratedObs = observeLeaf(SERRATED());
    expect(smooth.marginSmoothness).toBeGreaterThan(serratedObs.marginSmoothness);
  });

  it("membaca daun hijau sebagai daun, bukan bunga", () => {
    const obs = observeLeaf(LANCE());
    expect(obs.leafFraction).toBeGreaterThan(0.15);
    expect(obs.leafHue).not.toBe("unknown");
  });

  it("menemukan bunga kuning di bingkai", () => {
    const obs = observeLeaf(drawLeaf({ halfWidth: 60, halfHeight: 100, flower: [240, 210, 40] }));
    expect(obs.flowerHue).toBe("yellow");
  });

  it("menolak gambar kosong dengan kalimat yang bisa ditindaklanjuti", () => {
    const obs = observeLeaf(BLANK());
    expect(obs.usableFeatures).toBe(0);
    expect(obs.qualityNote).toMatch(/dekatkan|isi bingkai|latar/i);
  });

  it("stabil: gambar yang sama menghasilkan pengukuran yang sama", () => {
    expect(observeLeaf(LANCE())).toEqual(observeLeaf(LANCE()));
  });

  it("tidak meledak pada ukuran piksel yang tidak masuk akal", () => {
    const obs = observeLeaf({ data: new Uint8ClampedArray(0), width: 0, height: 0 });
    expect(obs.usableFeatures).toBe(0);
  });
});

describe("korpus ciri", () => {
  it("memberi ciri pembanding untuk setiap tumbuhan yang terbit", () => {
    for (const s of listPublished()) {
      expect(SIGNATURE_BY_ID[s.id], `ciri untuk ${s.id}`).toBeDefined();
    }
  });

  it("menyebut kerabat yang mudah tertukar untuk tumbuhan yang memang punya", () => {
    const kunyit = SIGNATURE_BY_ID["sp-kunyit"];
    expect(kunyit?.confusableWith).toContain("sp-temulawak");
    const temulawak = SIGNATURE_BY_ID["sp-temulawak"];
    expect(temulawak?.confusableWith).toContain("sp-kunyit");
  });

  it("tidak memakai id tumbuhan yang tidak ada di kitab", () => {
    for (const sig of SIGNATURES) {
      expect(getSpecies(sig.floraId), sig.floraId).toBeDefined();
      for (const near of sig.confusableWith ?? []) {
        expect(getSpecies(near), `${sig.floraId} → ${near}`).toBeDefined();
      }
    }
  });
});

describe("pencocokan ciri", () => {
  it("menaikkan skor tumbuhan yang bentuk dan pertulangannya sama-sama cocok", () => {
    /*
     * Daun lanset: temulawak (lanset/elips, sejajar) harus lebih tinggi
     * daripada tumbuhan berdaun bulat telur menyirip seperti kopi. Perhatikan
     * bahwa KUNYIT juga berdaun lanset — jadi yang diuji di sini adalah
     * kemampuan mengurutkan, bukan kemampuan memilih satu jenis dengan pasti.
     */
    const obs = observeLeaf(LANCE());
    const ranked = rankByObservation(obs);
    const position = (id: string) => ranked.findIndex((c) => c.floraId === id);
    expect(position("sp-temulawak")).toBeLessThan(position("sp-kopi-arabika"));
    expect(position("sp-temulawak")).toBeLessThan(position("sp-kelor"));
  });

  it("memberi alasan cocok DAN tidak cocok, bukan satu angka", () => {
    const obs = observeLeaf(ROUND());
    const sig = SIGNATURE_BY_ID["sp-sirih"]!;
    const c = scoreCandidate(obs, sig, "Sirih");
    expect(c.matches.length).toBeGreaterThan(2);
    expect(c.matches.every((m) => m.observed.length > 0 && m.expected.length > 0)).toBe(true);
    // Setiap ciri membawa nilai cocok/tidak yang eksplisit.
    expect(c.matches.every((m) => typeof m.matched === "boolean")).toBe(true);
  });

  it("tidak menghukum tumbuhan hanya karena bunganya tidak ada di foto", () => {
    const noFlower = observeLeaf(LANCE());
    expect(noFlower.flowerHue).toBe("none");
    const sig = SIGNATURE_BY_ID["sp-kunyit"]!;
    const c = scoreCandidate(noFlower, sig, "Kunyit");
    expect(c.matches.some((m) => m.feature === "Warna bunga")).toBe(false);
  });

  it("nama yang disebut pengguna menaikkan kandidat yang tepat", () => {
    const obs = observeLeaf(ROUND());
    const sig = SIGNATURE_BY_ID["sp-kelor"]!;
    const tanpa = scoreCandidate(obs, sig, "Kelor");
    const dengan = scoreCandidate(obs, sig, "Kelor", "kelor");
    expect(dengan.score).toBeGreaterThan(tanpa.score);
  });

  it("mengembalikan seluruh kitab, bukan potongan acak", () => {
    const ranked = rankByObservation(observeLeaf(LANCE()));
    expect(ranked.length).toBe(listPublished().length);
    const scores = ranked.map((r) => r.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });

  it("menahan diri di bawah plafon yang dinyatakan", () => {
    for (const c of rankByObservation(observeLeaf(LANCE()))) {
      expect(c.confidence).toBeLessThanOrEqual(IDENTITY_CEILING);
      expect(c.score).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("resolveHint", () => {
  it("menemukan nama umum, nama ilmiah, dan nama lokal", () => {
    expect(resolveHint("kunyit")?.id).toBe("sp-kunyit");
    expect(resolveHint("Andrographis paniculata")?.id).toBe("sp-sambiloto");
    expect(resolveHint("sambiroto")?.id).toBe("sp-sambiloto");
  });

  it("tidak menebak untuk nama yang tidak ada", () => {
    expect(resolveHint("xyzzy")).toBeUndefined();
    expect(resolveHint("ab")).toBeUndefined();
  });
});

describe("runAgents — sepuluh pemeriksa", () => {
  const kunyit = getSpecies("sp-kunyit")!;

  it("menjalankan tepat sepuluh pemeriksa dengan urutan tetap", () => {
    const agents = runAgents(kunyit, []);
    expect(agents).toHaveLength(10);
    expect(agents.map((a) => a.id)).toEqual(AGENTS.map((a) => a.id));
    expect(agents.map((a) => a.name)).toEqual([
      "Kualitas Foto",
      "Kecocokan Visual",
      "BotaniVision",
      "Farmakologi",
      "Toksikologi",
      "Regulasi BPOM",
      "Formulasi",
      "Budidaya",
      "Bahasa Budaya",
      "Provenans",
    ]);
  });

  it("menahan klaim khasiat saat kandidat belum dikonfirmasi", () => {
    const obs = observeLeaf(LANCE());
    const agents = runAgents(kunyit, [], { observation: obs, identityConfidence: 0.2 });
    const farm = agents.find((a) => a.id === "farmakologi")!;
    const form = agents.find((a) => a.id === "formulasi")!;
    expect(farm.status).toBe("warn");
    expect(farm.summary).toMatch(/ditahan|dikonfirmasi/i);
    expect(form.status).toBe("block");
  });

  it("tidak menahan apa pun saat tumbuhan dipilih sendiri oleh pengguna", () => {
    const agents = runAgents(kunyit, [], { identityConfidence: 1 });
    expect(agents.find((a) => a.id === "formulasi")!.status).toBe("ok");
    expect(agents.find((a) => a.id === "farmakologi")!.status).toBe("ok");
  });

  it("memblokir tumbuhan beracun di toksikologi, formulasi, dan regulasi", () => {
    const agents = runAgents(getSpecies("sp-kecubung")!, [], { identityConfidence: 1 });
    for (const id of ["toksikologi", "formulasi", "regulasi"]) {
      expect(agents.find((a) => a.id === id)!.status).toBe("block");
    }
  });

  it("menyebut naskah dan sitasi di pemeriksa Provenans", () => {
    const prov = runAgents(kunyit, [], { identityConfidence: 1 }).find((a) => a.id === "provenans")!;
    expect(prov.evidence.join(" ")).toMatch(/Farmakope|naskah|Kemenkes/i);
  });

  it("menyebut cara tanam dan panen di pemeriksa Budidaya", () => {
    const tanam = runAgents(kunyit, [], { identityConfidence: 1 }).find((a) => a.id === "budidaya")!;
    expect(tanam.evidence.join(" ")).toMatch(/Cahaya|Tanah|Perbanyakan/);
    expect(tanam.summary).toMatch(/tanam|panen/i);
  });

  it("menyebut wilayah tempat tumbuhan ini tercatat tumbuh", () => {
    const tanam = runAgents(kunyit, [], { identityConfidence: 1 }).find((a) => a.id === "budidaya")!;
    expect(tanam.evidence.join(" ")).toMatch(/Jawa|Sumatera|tercatat tumbuh/i);
  });

  it("memberi setiap pemeriksa ringkasan dan bukti yang tidak kosong", () => {
    for (const a of runAgents(kunyit, [], { identityConfidence: 1 })) {
      expect(a.summary.length).toBeGreaterThan(0);
      expect(a.evidence.length).toBeGreaterThan(0);
      expect(a.evidence.every((e) => e.length > 0)).toBe(true);
    }
  });

  it("menyebut obat yang dicatat pengguna", () => {
    const tox = runAgents(kunyit, ["Warfarin"], { identityConfidence: 1 }).find(
      (a) => a.id === "toksikologi",
    )!;
    expect(tox.evidence.join(" ")).toContain("Warfarin");
  });
});

describe("performScan — tiga jalan masuk", () => {
  const obsLance = observeLeaf(LANCE());
  const obsRound = observeLeaf(ROUND());

  it("menerima ciri yang diukur di perangkat tanpa mengirim gambar", () => {
    const out = performScanDetailed({ observation: obsRound });
    expect(out.result.mode).toBe("vision");
    expect(out.families.length).toBeGreaterThan(1);
    expect(JSON.stringify(out.result)).not.toMatch(/imageBase64/);
  });

  it("menandai kebutuhan konfirmasi saat foto belum meyakinkan", () => {
    const out = performScanDetailed({ observation: obsRound });
    expect(out.needsConfirmation).toBe(true);
    // Kalimatnya berubah saat klaim dipindahkan dari jenis ke golongan; yang
    // dijaga adalah maknanya — pengguna diberi tahu bahwa tumbuhan ini belum
    // pasti, bukan sekadar diberi angka.
    expect(out.result.interactionTriage.headline).toMatch(/belum dipastikan|jangan dikonsumsi/i);
  });

  it("nama yang disebut pengguna menentukan jenis di dalam golongan", () => {
    const out = performScanDetailed({ observation: obsLance, hint: "kunyit" });
    expect(out.result.species.id).toBe("sp-kunyit");
    expect(out.result.confidenceBasis).toMatch(/nama yang anda sebut|golongan/i);
  });

  it("bekerja dari nama saja, tanpa foto", () => {
    const res = performScan({ hint: "kecubung" });
    expect(res.species.id).toBe("sp-kecubung");
    expect(res.interactionTriage.level).toBe("MERAH");
  });

  it("menolak nama yang tidak ada dengan saran yang nyata, bukan menebak", () => {
    expect(() => performScan({ hint: "tumbuhan ajaib" })).toThrow(/belum ada di kitab/i);
  });

  it("menolak foto kosong dengan arahan memotret ulang", () => {
    expect(() => performScan({ observation: observeLeaf(BLANK()) })).toThrow(/daun/i);
  });

  it("berjalan penuh saat speciesId dipilih", () => {
    const res = performScan({ speciesId: "sp-sambiloto", drugs: ["Warfarin"] });
    expect(res.mode).toBe("assisted");
    expect(res.species.id).toBe("sp-sambiloto");
    expect(res.interactionTriage.level).toBe("MERAH");
    expect(res.confidenceBasis).toMatch(/Anda memilih/i);
  });

  it("menaikkan tumbuhan beracun ke MERAH apa pun pilihannya", () => {
    const res = performScan({ speciesId: "sp-jarak-pagar" });
    expect(res.interactionTriage.level).toBe("MERAH");
    expect(res.interactionTriage.headline).toMatch(/beracun/i);
  });

  it("menyatakan privasi yang benar: foto tidak pernah disimpan", () => {
    const res = performScan({ speciesId: "sp-kelor" });
    expect(res.privacy.notStored).toContain("foto asli");
    expect(res.privacy.retention).toMatch(/tidak disimpan/i);
  });

  it("menolak speciesId yang tidak ada", () => {
    expect(() => performScan({ speciesId: "sp-nope" })).toThrow(/tidak ditemukan/i);
  });

  it("selalu membawa disclaimer", () => {
    expect(performScan({ hint: "kelor" }).disclaimer).toBe(SCAN_DISCLAIMER);
  });

  it("menawarkan golongan beserta tumbuhan di dalamnya, bukan nama tanpa dasar", () => {
    const out = performScanDetailed({ observation: obsLance });
    expect(out.families.length).toBeGreaterThan(0);
    for (const f of out.families) {
      expect(f.label.length).toBeGreaterThan(3);
      expect(f.tell.length).toBeGreaterThan(10);
      expect(f.species.length).toBeGreaterThan(0);
      for (const sp of f.species) expect(sp.scientificName.length).toBeGreaterThan(3);
    }
  });
});

describe("catalogueStats", () => {
  it("melaporkan kitab yang konsisten", () => {
    const stats = catalogueStats();
    expect(stats.published).toBeGreaterThanOrEqual(19);
    expect(stats.toxic).toBeGreaterThanOrEqual(2);
    expect(stats.withSignature).toBe(stats.published);
  });
});

describe("kualitas pengukuran tidak boleh kembali ke tebakan", () => {
  it("dua foto berbeda menghasilkan kandidat teratas yang bisa berbeda", () => {
    // Inti keluhan lama: hash berkas membuat hasil selalu acak. Yang benar:
    // hasil DITENTUKAN oleh bentuk. Daun lebar dan daun sempit harus memilih
    // tumbuhan yang berbeda pada sebagian besar perbandingan.
    const ids = new Set<string>();
    for (const img of [LANCE(), ROUND(), SERRATED()]) {
      ids.add(rankByObservation(observeLeaf(img))[0]!.floraId);
    }
    expect(ids.size).toBeGreaterThan(1);
  });

  it("bukti setiap ciri dapat dibaca manusia", () => {
    const obs: LeafObservation = observeLeaf(SERRATED());
    const c = rankByObservation(obs)[0]!;
    for (const m of c.matches) {
      expect(m.observed).not.toMatch(/[0-9]{3,}/); // bukan angka mentah
      expect(m.expected.length).toBeGreaterThan(2);
    }
  });
});
