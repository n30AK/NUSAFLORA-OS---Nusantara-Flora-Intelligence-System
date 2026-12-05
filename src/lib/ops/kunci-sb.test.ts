import { describe, expect, it } from "vitest";
import { headerKunci, kunciJwt } from "./kunci-sb";

/**
 * NUSAFLORA OS — header kunci Supabase untuk dua generasi kunci.
 *
 * ── APA YANG PERNAH SALAH ─────────────────────────────────────────────────
 * Seluruh lapisan basis data mengirim kunci yang sama di `apikey` DAN di
 * `Authorization: Bearer`. Itu benar untuk kunci legacy (`service_role`, JWT),
 * dan akan menjadi 401 `Invalid JWT` begitu seseorang memakai kunci baru
 * (`sb_secret_…`) — karena platform mencoba mengurainya sebagai JWT padahal
 * ia bukan JWT. Gejalanya menyesatkan: "kunci ditolak", padahal kuncinya
 * benar dan yang salah bentuk header-nya.
 *
 * Uji ini memaku aturannya: `apikey` selalu; `Authorization` hanya untuk JWT.
 */

/** JWT service_role yang bentuknya sah (isi tidak penting bagi uji ini). */
const JWT_LEGACY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.tandaTanganPalsu123";

describe("kunciJwt: membedakan bentuk, bukan nama", () => {
  it("mengenali JWT legacy", () => {
    expect(kunciJwt(JWT_LEGACY)).toBe(true);
  });

  it("kunci rahasia baru BUKAN JWT", () => {
    expect(kunciJwt("sb_secret_-PTrUpQRSTUVWXYZ012345")).toBe(false);
  });

  it("kunci publishable baru BUKAN JWT", () => {
    expect(kunciJwt("sb_publishable_sf2yewihT9pTPbAMdPYBZQ_EALPTvk_")).toBe(
      false,
    );
  });

  it("string kosong dan sampah bukan JWT", () => {
    for (const s of ["", "abc", "a.b", "a.b.c.d", "aaa.bbb.ccc"]) {
      /* "aaa.bbb.ccc" tiga bagian tanpa titik di dalamnya — sebenarnya sah
         secara bentuk; ia harus dianggap JWT supaya perilakunya sama dengan
         kunci legacy yang bentuknya serupa. */
      if (s === "aaa.bbb.ccc") {
        expect(kunciJwt(s)).toBe(true);
        continue;
      }
      expect(kunciJwt(s), s).toBe(false);
    }
  });
});

describe("headerKunci: apa yang dikirim", () => {
  it("kunci baru: HANYA apikey", () => {
    const h = headerKunci("sb_secret_abc123");
    expect(h.apikey).toBe("sb_secret_abc123");
    /* Ini inti perbaikannya. */
    expect(h.Authorization).toBeUndefined();
    expect(Object.keys(h)).toEqual(["apikey"]);
  });

  it("kunci legacy: apikey + Authorization", () => {
    const h = headerKunci(JWT_LEGACY);
    expect(h.apikey).toBe(JWT_LEGACY);
    expect(h.Authorization).toBe(`Bearer ${JWT_LEGACY}`);
  });

  it("kunci publishable: hanya apikey (dipakai pembacaan publik)", () => {
    const h = headerKunci("sb_publishable_sf2yewihT9pTPbAMdPYBZQ_EALPTvk_");
    expect(h.Authorization).toBeUndefined();
  });

  it("kunci kosong tidak menghasilkan header apa pun", () => {
    /* Penting: jangan mengirim `apikey: ""` — itu terlihat seperti percobaan
       autentikasi yang gagal, bukan "belum dikonfigurasi". */
    expect(headerKunci("")).toEqual({});
  });
});

describe("seluruh pemanggil memakai helper ini", () => {
  /*
   * Uji berbasis berkas: satu tempat yang lupa diperbarui berarti satu jalur
   * yang tetap mengirim `Authorization` untuk kunci baru — dan jalur itu
   * kemungkinan besar bukan yang dipakai saat menguji.
   */
  const berkas = [
    "src/lib/ops/repo.ts",
    "src/lib/ops/sesi.ts",
    "src/lib/ops/temuan.ts",
    "src/lib/ops/tindakan.ts",
    "src/lib/ops/telemetry.ts",
    "src/lib/codex/supabase.ts",
  ];

  it("tidak ada yang menulis Authorization: Bearer sendiri", async () => {
    const { readFileSync } = await import("node:fs");
    for (const b of berkas) {
      const isi = readFileSync(b, "utf8");
      expect(isi, `${b} masih menyusun Bearer sendiri`).not.toMatch(
        /Authorization:\s*`Bearer/,
      );
      expect(isi, `${b} tidak memakai headerKunci`).toContain("headerKunci(");
    }
  });
});
