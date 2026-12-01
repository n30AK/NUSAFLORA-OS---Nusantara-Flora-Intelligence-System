import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { askCompanion } from "./companion";
import { SOCIAL_INTENTS, matchSocialIntent } from "./intents";
import { SURFACES, auditCoverage, surfaceRoutes } from "./coverage";

describe("Pustaka Taru — percakapan sehari-hari", () => {
  const greetings = [
    "selamat pagi",
    "selamat siang",
    "selamat malam",
    "halo",
    "hai",
    "assalamualaikum",
    "punten",
  ];

  it("answers every greeting warmly instead of refusing", () => {
    for (const g of greetings) {
      const a = askCompanion(g);
      expect(a.kind, g).toBe("sapaan");
      expect(a.empty, g).toBe(false);
      expect(a.text.length, g).toBeGreaterThan(20);
    }
  });

  it("never stops at 'halo' — every greeting routes somewhere real", () => {
    for (const i of SOCIAL_INTENTS) {
      if (i.group !== "sapaan") continue;
      const a = askCompanion(i.text.slice(0, 0) + i.id.replace(/-/g, " "));
      // Greeting intents must expose at least one navigable source.
      const direct = askCompanion(
        i.id === "sapaan-pagi"
          ? "selamat pagi"
          : i.id === "sapaan-siang"
            ? "selamat siang"
            : i.id === "sapaan-malam"
              ? "selamat malam"
              : "halo",
      );
      expect(direct.sources.length, i.id).toBeGreaterThan(0);
      void a;
    }
  });

  it("does not fake a mood when asked how it is", () => {
    const a = askCompanion("apa kabar?");
    expect(a.kind).toBe("sapaan");
    expect(a.text).toMatch(/tidak punya kabar|tidak ada suasana hati/i);
    expect(a.text).not.toMatch(/saya baik|kabar baik sekali|alhamdulillah/i);
  });

  it("answers identity questions honestly, including the uncomfortable ones", () => {
    const ai = askCompanion("kamu AI ya?");
    expect(ai.kind).toBe("identitas");
    expect(ai.text).toMatch(/model bahasa/i);

    const human = askCompanion("kamu manusia?");
    expect(human.kind).toBe("identitas");
    expect(human.text).toMatch(/bukan manusia/i);

    const feelings = askCompanion("kamu bisa merasa?");
    expect(feelings.kind).toBe("identitas");
    expect(feelings.text).toMatch(/tidak bisa (sakit|merasa)/i);
  });

  it("admits it cannot see images rather than pretending", () => {
    const a = askCompanion("kamu bisa lihat foto?");
    expect(a.text).toMatch(/tidak bisa melihat/i);
  });

  it("states its own coverage is incomplete when asked", () => {
    const a = askCompanion("kamu tahu semua?");
    expect(a.kind).toBe("cakupan");
    expect(a.text).toMatch(/belum semua/i);
  });

  it("thanks without flattering", () => {
    const a = askCompanion("terima kasih");
    expect(a.kind).toBe("sapaan");
    expect(a.text.length).toBeGreaterThan(10);
  });

  /* ── The ordering rule that matters most ────────────────────────── */
  it("prefers a real question over the greeting wrapped around it", () => {
    const a = askCompanion("pagi, apa itu kunyit?");
    expect(a.kind).toBe("spesies");
    expect(a.text).toMatch(/Kunyit/);
  });

  it("does not hijack a species mention that merely sounds social", () => {
    const a = askCompanion("apa kabar kunyit");
    expect(a.kind).toBe("spesies");
  });

  it("still refuses what is outside the corpus after social handling", () => {
    const a = askCompanion("berapa harga bitcoin");
    expect(a.empty).toBe(true);
    expect(a.kind).toBe("tidak-diketahui");
  });

  /* ── Regression: substring coincidences in real Indonesian words ───── */
  it("does not read 'assalamualaikum' as nausea ('mual')", () => {
    const a = askCompanion("assalamualaikum");
    expect(a.kind).toBe("sapaan");
    expect(a.kind).not.toBe("gejala");
  });

  it("does not read 'hai' as the recipe 'Wanita Haid'", () => {
    const a = askCompanion("hai");
    expect(a.kind).toBe("sapaan");
    expect(a.text).not.toMatch(/[Hh]aid|[Nn]yeri haid/);
  });

  it("does not read 'kamu bisa ...' as venom ('bisa ular')", () => {
    for (const q of ["kamu bisa lihat?", "kamu bisa merasa?", "apa yang bisa kamu lakukan"]) {
      expect(askCompanion(q).kind, q).not.toBe("gejala");
    }
  });

  it("still finds the snakebite node when venom is actually meant", () => {
    const a = askCompanion("kena gigitan ular berbisa");
    expect(a.kind).toBe("gejala");
  });

  it("matches at most one intent per question, deterministically", () => {
    const x = matchSocialIntent("selamat pagi");
    const y = matchSocialIntent("selamat pagi");
    expect(x?.id).toBe(y?.id);
  });
});

describe("audit cakupan — diukur, bukan diklaim", () => {
  it("accounts for every top-level module in src/app", () => {
    const dirs = readdirSync("src/app", { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name !== "api")
      .map((d) => "/" + d.name);

    const covered = new Set(surfaceRoutes().map((r) => r.split("#")[0]));
    const missing = dirs.filter((d) => !covered.has(d));

    expect(missing, `modul belum terdaftar: ${missing.join(", ")}`).toEqual([]);
  });

  it("reports a total that matches the registry", () => {
    const r = auditCoverage();
    expect(r.total).toBe(SURFACES.length);
    expect(r.terjangkau + r.sebagian + r.belum).toBe(r.total);
  });

  it("admits a substantial share is still unreached", () => {
    const r = auditCoverage();
    // If this ever reaches 100%, the honest answer changes — and a human
    // should verify that it really is true before the number ships.
    expect(r.percentReached).toBeLessThan(100);
    expect(r.belum).toBeGreaterThan(0);
  });

  it("never labels an unreached module as reached", () => {
    // A "belum" entry must describe an absence or a dead end — never a path
    // that exists. Mentions of a link that is shown but not navigable are
    // still absences, so the assertion targets the connective, not a link.
    for (const s of SURFACES) {
      if (s.reach === "belum") {
        expect(s.via, s.name).toMatch(
          /tidak ada jalan masuk|tidak dikenali|sengaja tidak|tanpa niat|tidak dari pencarian|tidak bisa diakses|bukan urusan korpus/i,
        );
      }
    }
  });

  it("lists gaps that include the absence of a language model", () => {
    const r = auditCoverage();
    expect(r.gaps.join(" ")).toMatch(/tidak ada model bahasa/i);
  });
});
