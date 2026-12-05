import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * NUSAFLORA OS — uji lapisan suntingan korpus.
 *
 * ── APA YANG DIJAGA UJI INI ───────────────────────────────────────────────
 * Lapisan ini berdiri di antara dashboard dan halaman publik, dan kesalahan
 * yang paling berbahaya bukan kesalahan yang melempar — melainkan yang
 * diam-diam mengubah isi korpus. Karena itu yang diuji di sini bukan "apakah
 * ia menyimpan", melainkan **apa yang ia TOLAK**:
 *
 *   · entri yang tidak ada di kode tidak boleh dibuat dari dashboard;
 *   · bidang di luar daftar tertutup tidak boleh masuk;
 *   · teks wajib tidak boleh dikosongkan;
 *   · `verified` tidak boleh disunting;
 *   · baris yatim di basis data tidak boleh muncul di aplikasi.
 *
 * Satu lagi: bila Supabase gagal dibaca, aplikasi harus tetap tampil dengan
 * korpus kode — bukan kosong. Itu janji yang paling mudah dilanggar tanpa
 * sadar, dan paling mahal akibatnya.
 */

const sb = vi.fn();
const sbTulis = vi.fn();
let mode: "supabase" | "berkas" = "supabase";

vi.mock("@/lib/ops/repo", () => ({
  sb: (...a: unknown[]) => sb(...a),
  sbTulis: (...a: unknown[]) => sbTulis(...a),
  modeRepo: () => mode,
}));

const { BIDANG_TERSUNTING, bacaKorpus, daftarSpesiesTersunting, simpanFlora } =
  await import("./korpus");
const { FLORA, FLORA_BY_ID } = await import("@/lib/codex/flora");

const ID = FLORA[0]!.id;

beforeEach(() => {
  sb.mockReset();
  sbTulis.mockReset();
  mode = "supabase";
  sbTulis.mockResolvedValue(true);
});

describe("bacaKorpus: menimpa, tidak mengganti", () => {
  it("tanpa basis data mengembalikan korpus kode apa adanya", async () => {
    mode = "berkas";
    const h = await bacaKorpus();
    expect(h.sumber).toBe("kode");
    expect(h.disunting).toBe(0);
    expect(h.flora).toHaveLength(FLORA.length);
  });

  it("gagal membaca = jatuh ke kode, bukan korpus kosong", async () => {
    sb.mockRejectedValue(new Error("jaringan mati"));
    const h = await bacaKorpus();
    expect(h.sumber).toBe("kode");
    expect(h.flora).toHaveLength(FLORA.length);
  });

  it("menerapkan suntingan pada entri yang cocok", async () => {
    sb.mockResolvedValue([
      { id: ID, common_name: "Nama Suntingan", claim_allowed: "Klaim baru" },
    ]);
    const h = await bacaKorpus();
    expect(h.sumber).toBe("supabase");
    expect(h.disunting).toBe(1);
    const f = h.flora.find((x) => x.id === ID)!;
    expect(f.commonName).toBe("Nama Suntingan");
    expect(f.claimAllowed).toBe("Klaim baru");
  });

  it("bidang yang tidak disunting tetap dari kode", async () => {
    const asli = FLORA_BY_ID[ID]!;
    sb.mockResolvedValue([{ id: ID, common_name: "Hanya Nama" }]);
    const h = await bacaKorpus();
    const f = h.flora.find((x) => x.id === ID)!;
    expect(f.family).toBe(asli.family);
    expect(f.citationIds).toEqual(asli.citationIds);
    expect(f.verified).toBe(asli.verified);
  });

  it("baris yatim di basis data diabaikan", async () => {
    /*
     * Entri yang dihapus dari kode lewat Git tidak boleh hidup kembali hanya
     * karena barisnya masih ada di Supabase.
     */
    sb.mockResolvedValue([
      { id: "sp-tidak-ada-di-kode", common_name: "Hantu" },
      { id: ID, common_name: "Sah" },
    ]);
    const h = await bacaKorpus();
    expect(h.flora).toHaveLength(FLORA.length);
    expect(h.flora.some((x) => x.id === "sp-tidak-ada-di-kode")).toBe(false);
    expect(h.disunting).toBe(1);
  });
});

describe("simpanFlora: yang ditolak", () => {
  it("menolak entri yang tidak ada di kode", async () => {
    const h = await simpanFlora(
      { id: "sp-karangan", bidang: { commonName: "X" } },
      "uji",
    );
    expect(h.ok).toBe(false);
    expect(h.galat).toMatch(/Git/);
    expect(sbTulis).not.toHaveBeenCalled();
  });

  it("menolak bidang di luar daftar tertutup", async () => {
    const h = await simpanFlora(
      { id: ID, bidang: { verified: true } as never },
      "uji",
    );
    expect(h.ok).toBe(false);
    expect(h.galat).toContain("verified");
    expect(sbTulis).not.toHaveBeenCalled();
  });

  it("menolak teks kosong", async () => {
    const h = await simpanFlora(
      { id: ID, bidang: { commonName: "   " } },
      "uji",
    );
    expect(h.ok).toBe(false);
    expect(h.galat).toMatch(/tidak boleh dikosongkan/);
    expect(sbTulis).not.toHaveBeenCalled();
  });

  it("tanpa bidang berubah = sukses tanpa menulis", async () => {
    const h = await simpanFlora({ id: ID, bidang: {} }, "uji");
    expect(h.ok).toBe(true);
    expect(h.bidangDiubah).toEqual([]);
    expect(sbTulis).not.toHaveBeenCalled();
  });

  it("menolak dengan jelas saat jalur berkas", async () => {
    mode = "berkas";
    const h = await simpanFlora({ id: ID, bidang: { commonName: "X" } }, "uji");
    expect(h.ok).toBe(false);
    expect(h.galat).toMatch(/basis data/i);
  });
});

describe("simpanFlora: yang ditulis", () => {
  it("upsert, bukan insert polos — entri bisa sudah ada", async () => {
    await simpanFlora({ id: ID, bidang: { commonName: "Baru" } }, "uji");
    const [url, opsi] = sbTulis.mock.calls[0]!;
    expect(url).toBe("flora_taxa?on_conflict=id");
    expect((opsi as { prefer: string }).prefer).toContain("merge-duplicates");
    const badan = JSON.parse((opsi as { body: string }).body);
    expect(badan).toMatchObject({ id: ID, common_name: "Baru" });
    expect(badan.version).toMatch(/^sunting-/);
  });

  it("memetakan nama bidang kode ke kolom basis data", async () => {
    await simpanFlora(
      {
        id: ID,
        bidang: { claimAllowed: "A", doseNote: "B", protectedId: true },
      },
      "uji",
    );
    const badan = JSON.parse(
      (sbTulis.mock.calls[0]![1] as { body: string }).body,
    );
    expect(badan).toMatchObject({
      claim_allowed: "A",
      dose_note: "B",
      protected_id: true,
    });
    expect(badan.claimAllowed).toBeUndefined();
  });

  it("meninggalkan jejak di ops_actions", async () => {
    await simpanFlora(
      { id: ID, bidang: { commonName: "Baru" } },
      "editor@nusaflora.id",
    );
    const panggilan = sbTulis.mock.calls.find(([u]) => u === "ops_actions");
    expect(panggilan).toBeTruthy();
    const badan = JSON.parse((panggilan![1] as { body: string }).body);
    expect(badan).toMatchObject({
      kind: "sunting-flora",
      mode: "manual",
      actor: "editor@nusaflora.id",
      ok: true,
    });
    expect(badan.summary).toContain(ID);
    expect(badan.summary).toContain("commonName");
  });

  it("kegagalan tulis dilaporkan, bukan didiamkan", async () => {
    sbTulis.mockResolvedValue(false);
    const h = await simpanFlora({ id: ID, bidang: { commonName: "X" } }, "uji");
    expect(h.ok).toBe(false);
    expect(h.galat).toMatch(/kunci server/i);
  });
});

describe("daftar tertutup", () => {
  it("tidak memuat id, verified, atau version", () => {
    for (const terlarang of ["id", "verified", "version", "citationIds"]) {
      expect(BIDANG_TERSUNTING as readonly string[]).not.toContain(terlarang);
    }
  });

  it("setiap bidang ada di tipe FloraTaxon", () => {
    const contoh = FLORA[0]!;
    for (const b of BIDANG_TERSUNTING) {
      expect(contoh).toHaveProperty(b);
    }
  });
});

describe("daftarSpesiesTersunting", () => {
  it("memuat semua spesies kode dengan jumlah sitasinya", () => {
    const d = daftarSpesiesTersunting();
    expect(d).toHaveLength(FLORA.length);
    for (const s of d) {
      expect(s.sitasi).toBe(FLORA_BY_ID[s.id]!.citationIds.length);
    }
  });
});
