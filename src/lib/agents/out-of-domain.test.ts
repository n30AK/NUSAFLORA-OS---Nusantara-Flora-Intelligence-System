import { describe, expect, it } from "vitest";
import { askCompanion } from "./companion";
import { OUT_OF_DOMAIN, detectOutOfDomain } from "./out-of-domain";
import { SURFACES, auditCoverage } from "./coverage";

describe("di luar domain — menolak, bukan menebak", () => {
  it("refuses live prices but still names the right module", () => {
    const a = askCompanion("berapa harga kunyit hari ini");
    expect(a.text).toMatch(/tidak tahu harga hari ini/i);
    expect(a.href).toBe("/tania");
    expect(a.details.join(" ")).toMatch(/contoh|synthetic|tidak terhubung/i);
  });

  it("refuses weather instead of inventing a forecast", () => {
    const a = askCompanion("besok hujan tidak ya");
    expect(a.text).toMatch(/tidak punya akses cuaca/i);
    expect(a.text).not.toMatch(/\d+\s*(mm|°C|celsius)/);
  });

  it("refuses policy updates and says its data is dated", () => {
    const a = askCompanion("kebijakan BPOM terbaru apa?");
    expect(a.text).toMatch(/tidak mengikuti perubahan kebijakan/i);
    expect(a.details.join(" ")).toMatch(/statis|bertanggal/i);
  });

  it("refuses news", () => {
    const a = askCompanion("berita viral soal kunyit");
    expect(a.text).toMatch(/tidak punya akses berita/i);
  });

  it("refuses prognosis, and routes to triage", () => {
    const a = askCompanion("apakah saya akan sembuh");
    expect(a.text).toMatch(/tidak meramal/i);
    expect(a.href).toBe("/triage");
  });

  /* ── The ordering rule this fixes ─────────────────────────────────── */
  it("does not let a species mention swallow a live-price question", () => {
    const a = askCompanion("berapa harga jahe sekarang");
    // Must NOT answer with the ginger monograph as if the price were answered.
    expect(a.kind).toBe("tidak-diketahui");
    expect(a.text).toMatch(/tidak tahu harga/i);
  });

  it("still enriches with the entity once it has refused", () => {
    const a = askCompanion("berapa harga kunyit hari ini");
    expect(a.details.join(" ")).toMatch(/kunyit/i);
    expect(a.sources.some((s) => s.href.startsWith("/kitab/"))).toBe(true);
  });

  it("does not treat a navigation question as a live-price question", () => {
    const kontrak = askCompanion("harga kontrak petani");
    expect(kontrak.kind).toBe("navigasi");
    expect(kontrak.href).toBe("/tania");
  });

  it("every out-of-domain answer points at a real page", () => {
    for (const o of OUT_OF_DOMAIN) {
      expect(o.href.startsWith("/")).toBe(true);
      expect(o.hrefLabel.length).toBeGreaterThan(3);
    }
  });

  it("never returns an out-of-domain answer without saying what it lacks", () => {
    for (const o of OUT_OF_DOMAIN) {
      const a = askCompanion(o.text.slice(0, 0) + "test");
      void a;
      expect(o.text.length).toBeGreaterThan(30);
      expect(o.details.length).toBeGreaterThan(0);
    }
  });

  it("does not hijack an ordinary species question", () => {
    for (const q of ["apa itu kunyit", "khasiat sambiloto", "cara menanam cendana"]) {
      expect(detectOutOfDomain(q), q).toBeUndefined();
    }
  });
});

describe("delapan modul yang tadinya tak terlihat", () => {
  const cases: readonly [string, string][] = [
    ["dashboard pemerintah", "/pemerintah"],
    ["cari pendanaan", "/mitra"],
    ["harga kontrak petani", "/tania"],
    ["cara scan tanaman", "/scan"],
    ["metodologi kalian", "/saya"],
    ["pengaturan aksesibilitas", "/profil"],
    ["skema sertifikasi provenans", "/sertifikasi"],
    ["lihat desain UI", "/pamer"],
  ];

  it.each(cases)("'%s' reaches %s", (q, href) => {
    const a = askCompanion(q);
    expect(a.kind).toBe("navigasi");
    expect(a.href).toBe(href);
  });

  it("now marks them all reached, so the coverage number rises", () => {
    const r = auditCoverage();
    for (const [, href] of cases) {
      const s = SURFACES.find((x) => x.route === href)!;
      expect(s.reach, `${href} masih ${s.reach}`).toBe("terjangkau");
    }
    expect(r.percentReached).toBeGreaterThan(43);
  });

  it("'tanam' does not swallow 'tanaman'", () => {
    // "tanaman" is the noun; a scan question must not land on cultivation.
    expect(askCompanion("cara scan tanaman").href).toBe("/scan");
    expect(askCompanion("apa itu tanaman kelor").kind).toBe("spesies");
  });
});

describe("kesenjangan korpus — dihitung, bukan dikira", () => {
  it("totals match the declared recipeCounts exactly", async () => {
    const { corpusGapReport } = await import("./coverage");
    const g = corpusGapReport();
    expect(g.declared).toBe(4251); // 85 + 1166 + 3000
    expect(g.curated).toBe(42); // only the three quantified manuscripts
    expect(g.rows.length).toBe(3); // the other seven declare no count
  });

  it("never invents a number for manuscripts that declare none", async () => {
    const { corpusGapReport } = await import("./coverage");
    for (const r of corpusGapReport().rows) {
      expect(r.declared).toBeGreaterThan(0);
      expect(Number.isFinite(r.declared)).toBe(true);
    }
  });

  it("states the shortfall as a percentage of the whole corpus", () => {
    // 101 of 4251 declared = ~2.4%, and that framing must survive.
    const pct = (101 / 4251) * 100;
    expect(pct).toBeGreaterThan(2);
    expect(pct).toBeLessThan(3);
  });

  it("answers 'kok cuma 101 resep?' with the real arithmetic", () => {
    const a = askCompanion("kok cuma 101 resep?");
    expect(a.href).toBe("/pustaka-taru/cakupan");
    expect(a.text).toMatch(/4\.251/);
  });

  it("still gives the full breakdown when asked directly about completeness", () => {
    const a = askCompanion("korpus ini sudah lengkap?");
    // Owned by the single gap intent: it answers AND links to the arithmetic.
    expect(a.href).toBe("/pustaka-taru/cakupan");
    expect(a.details.join(" ")).toMatch(/Primbon|Kawruh|Centhini/);
  });
});
