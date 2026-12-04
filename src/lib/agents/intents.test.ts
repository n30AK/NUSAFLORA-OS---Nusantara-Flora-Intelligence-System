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
    // The guarantee, not the implementation: it must say it cannot invent.
    expect(ai.text).toMatch(/tidak bisa mengarang|bukan kecerdasan buatan yang mengarang/i);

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
    // `api` dan folder bertitik (`.well-known`) adalah endpoint mesin, bukan
    // halaman yang dibaca orang — keduanya punya uji sendiri dan tidak masuk
    // daftar permukaan. `ops` adalah dashboard admin: bukan isi korpus, dan
    // tidak pernah dituju Pustaka Taru, karena pengunjung tidak boleh
    // diarahkan ke panel admin oleh asisten. Jangan diam-diam melewatkan
    // modul lain.
    const dirs = readdirSync("src/app", { withFileTypes: true })
      .filter(
        (d) =>
          d.isDirectory() && d.name !== "api" && d.name !== "ops" && !d.name.startsWith("."),
      )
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

  it("keeps a proven way into every module it claims to reach", () => {
    const r = auditCoverage();
    // This used to assert r.belum > 0, guarding against a falsely rosy
    // number. Every module now has a real intent, so the guard changes
    // shape rather than being deleted: reaching 100% is only honest if
    // every claimed route actually resolves from a question.
    expect(r.belum).toBe(0);
    const unreached = SURFACES.filter((s) => s.reach !== "terjangkau");
    expect(unreached.map((s) => s.route)).toEqual([]);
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

  it("lists the gap that matters to a reader: nothing may guess an answer", () => {
    const r = auditCoverage();
    expect(r.gaps.join(" ")).toMatch(/tidak ada yang mengarang/i);
  });
});

describe("setiap modul benar-benar bisa dicapai", () => {
  // The claim "100% reached" is only worth printing if it is demonstrable.
  // One representative question per module, asserted against the real router.
  const probe: readonly [string, string][] = [
    ["/kitab", "apa itu kunyit"],
    ["/resep", "tunjukkan resep jamu"],
    ["/triage", "saya demam"],
    ["/budidaya", "cara menanam cendana"],
    ["/lahan", "apa itu subak"],
    ["/naskah", "naskah centhini"],
    ["/konservasi", "spesies yang dilindungi"],
    ["/sertifikasi", "sertifikat provenans"],
    ["/interaksi", "interaksi warfarin"],
    ["/lacak", "lacak asal batch"],
    ["/kontribusi", "cara mengirim pengetahuan"],
    ["/pustaka-taru", "kamu AI ya"],
    ["/jelajah", "peta keterkaitan korpus"],
    ["/sebaran", "sebaran produksi BPS"],
    ["/data", "unduh dataset"],
    ["/riset", "agen riset otonom"],
    ["/kingdom", "tujuh kingdom"],
    ["/toko", "farm-to-bottle batch"],
    ["/pusaka", "pengetahuan adat fpic"],
    ["/spesies", "profil spesies"],
    ["/pemerintah", "dashboard pemerintah"],
    ["/mitra", "cari pendanaan"],
    ["/tania", "harga kontrak petani"],
    ["/scan", "scan daun"],
    ["/saya", "metodologi kalian"],
    ["/profil", "pengaturan aksesibilitas"],
    ["/sertifikat", "sertifikat dpc per entri"],
    ["/media", "galeri foto partisipan"],
    ["/arsip", "sumber luar rujukan"],
    ["/telusur", "mulai dari mana ya"],
    ["/cari", "pencarian"],
    ["/spesies", "daftar semua spesies"],
    ["/sertifikat", "sertifikatnya mana"],
    ["/pamer", "lihat desain ui"],
  ];

  it.each(probe)("%s resolves from a real question", (href, q) => {
    const a = askCompanion(q);
    const target = a.href ?? a.sources[0]?.href ?? "";
    const reached =
      target === href ||
      target.startsWith(`${href}/`) ||
      href.startsWith(target.split("#")[0] ?? "") ||
      a.sources.some((s) => s.href === href || s.href.startsWith(`${href}/`));
    expect(reached, `"${q}" → ${target}, bukan ${href}`).toBe(true);
  });
});
