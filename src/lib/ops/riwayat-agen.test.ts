import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * NUSAFLORA OS — ringkasan riwayat pemeriksaan agen.
 *
 * ── APA YANG DIJAGA ───────────────────────────────────────────────────────
 * Tabel `ops_agent_runs` ada sejak migrasi 006 dan lama tidak ditulis siapa
 * pun; setelah penulisan ditambahkan, pembacanya juga belum ada. Data yang
 * ditulis tanpa dibaca sama saja dengan tidak ada.
 *
 * Yang paling mudah salah di sini bukan penjumlahan, melainkan membedakan
 * "belum pernah ada riwayat" dari "riwayatnya tidak terbaca". Kalau keduanya
 * ditampilkan sebagai "belum ada", kegagalan basis data berubah menjadi
 * pernyataan tenang yang salah.
 */

const sb = vi.fn();
let mode: "supabase" | "berkas" = "supabase";

vi.mock("@/lib/ops/repo", () => ({
  sb: (...a: unknown[]) => sb(...a),
  modeRepo: () => mode,
}));

const { ringkasRiwayatAgen } = await import("./riwayat-agen");

const baris = (agent: string, ok: boolean, findings: number, at: string) => ({
  agent,
  ok,
  findings,
  at,
});

beforeEach(() => {
  sb.mockReset();
  mode = "supabase";
});

describe("membedakan tidak terbaca dari kosong", () => {
  it("mode berkas → null, bukan array kosong", async () => {
    mode = "berkas";
    expect(await ringkasRiwayatAgen()).toBeNull();
  });

  it("gagal membaca → null", async () => {
    sb.mockRejectedValue(new Error("jaringan mati"));
    expect(await ringkasRiwayatAgen()).toBeNull();
  });

  it("berhasil tapi belum ada baris → array kosong", async () => {
    sb.mockResolvedValue([]);
    expect(await ringkasRiwayatAgen()).toEqual([]);
  });
});

describe("menghitung per agen", () => {
  it("menjumlah jalan dan gagal, dan memakai temuan TERBARU", async () => {
    sb.mockResolvedValue([
      /* Urutan dari basis data: terbaru lebih dulu. */
      baris("korpus", false, 3, "2026-12-05T03:00:00Z"),
      baris("korpus", true, 1, "2026-12-05T02:00:00Z"),
      baris("keamanan", true, 0, "2026-12-05T01:00:00Z"),
    ]);
    const r = await ringkasRiwayatAgen();
    const korpus = r!.find((x) => x.agent === "korpus")!;
    expect(korpus.jalan).toBe(2);
    expect(korpus.gagal).toBe(1);
    /* Baris pertama = terbaru; angkanya tidak boleh tertimpa baris lama. */
    expect(korpus.temuanTerakhir).toBe(3);
    expect(korpus.terakhir).toBe("2026-12-05T03:00:00Z");
  });

  it("agenda yang sering jalan muncul lebih dulu", async () => {
    sb.mockResolvedValue([
      baris("a", true, 0, "2026-12-05T03:00:00Z"),
      baris("b", true, 0, "2026-12-05T02:00:00Z"),
      baris("b", true, 0, "2026-12-05T01:00:00Z"),
    ]);
    const r = await ringkasRiwayatAgen();
    expect(r![0]!.agent).toBe("b");
  });

  it("membatasi jumlah yang diambil", async () => {
    sb.mockResolvedValue([]);
    await ringkasRiwayatAgen(10_000);
    const jalur = String(sb.mock.calls[0]![0]);
    /* Batas atas 500: satu permintaan tidak boleh menarik seluruh tabel. */
    expect(jalur).toContain("limit=500");
  });
});

describe("rute memang menulis riwayat", () => {
  it("POST /api/ops/agen menulis ke ops_agent_runs", async () => {
    const { readFileSync } = await import("node:fs");
    const rute = readFileSync("src/app/api/ops/agen/route.ts", "utf8");
    expect(rute).toContain('sbTulis("ops_agent_runs"');
    expect(rute).toContain("findings:");
  });

  it("halaman agen membaca riwayat itu", async () => {
    const { readFileSync } = await import("node:fs");
    const hal = readFileSync("src/app/ops/agen/page.tsx", "utf8");
    expect(hal).toContain("ringkasRiwayatAgen");
    expect(hal).toContain("riwayat={riwayat}");
  });
});
