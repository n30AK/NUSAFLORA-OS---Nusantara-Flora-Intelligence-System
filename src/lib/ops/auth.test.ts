import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  COOKIE_ADMIN,
  SESI_JAM,
  boleh,
  buatToken,
  hashPassword,
  hashToken,
  normaliseEmail,
  opsiCookie,
  periksaKredensial,
  sesiBerakhir,
  verifyPassword,
} from "./auth";

/**
 * NUSAFLORA OS — uji autentikasi dashboard admin.
 *
 * ── YANG DIKUNCI DI SINI ──────────────────────────────────────────────────
 * Kesalahan pada lapisan ini tidak menghasilkan pesan galat yang jelas; ia
 * menghasilkan dashboard yang dapat dimasuki orang yang salah, dan tidak ada
 * yang menyadarinya. Karena itu yang diuji bukan "fungsi mengembalikan nilai"
 * melainkan sifat-sifat yang harus selalu benar:
 *
 *   · kata sandi mentah TIDAK PERNAH tersimpan;
 *   · hash yang sama kata sandinya cocok, yang beda tidak;
 *   · token sesi tidak dapat diturunkan dari hash-nya;
 *   · peran tidak dapat naik sendiri;
 *   · skrip pembuat akun memakai format hash yang sama dengan aplikasi.
 */

const SANDI = "kunyit-manis-25";

describe("hash kata sandi", () => {
  it("tidak pernah menyimpan kata sandi mentah", () => {
    const h = hashPassword(SANDI);
    expect(h).not.toContain(SANDI);
    expect(h.startsWith("scrypt$")).toBe(true);
  });

  it("menerima kata sandi yang benar", () => {
    expect(verifyPassword(SANDI, hashPassword(SANDI))).toBe(true);
  });

  it("menolak kata sandi yang salah, termasuk yang mirip", () => {
    const h = hashPassword(SANDI);
    expect(verifyPassword("kunyit-manis-26", h)).toBe(false);
    expect(verifyPassword("Kunyit-manis-25", h)).toBe(false);
    expect(verifyPassword("", h)).toBe(false);
  });

  it("menghasilkan hash berbeda untuk kata sandi yang sama (garam acak)", () => {
    // Tanpa garam, dua akun dengan sandi sama akan punya hash sama — dan satu
    // tabel tebakan membuka keduanya sekaligus.
    expect(hashPassword(SANDI)).not.toBe(hashPassword(SANDI));
  });

  it("menolak hash yang rusak tanpa melempar", () => {
    for (const rusak of [
      "",
      "bukan-hash",
      "scrypt$1$2$3$4",
      "scrypt$x$y$z$AAAA$BBBB",
    ]) {
      expect(() => verifyPassword(SANDI, rusak)).not.toThrow();
      expect(verifyPassword(SANDI, rusak), rusak).toBe(false);
    }
  });
});

describe("skrip pembuat akun memakai format yang sama", () => {
  it("hash dari skrip dapat diverifikasi aplikasi", () => {
    /*
     * Ini uji yang menangkap kesalahan paling mahal di lapisan ini: dua
     * implementasi hash yang perlahan menyimpang. Skrip membuat akun, aplikasi
     * memverifikasi; bila keduanya tidak sepakat, akun tidak akan pernah bisa
     * dipakai masuk dan tidak ada pesan galat yang menjelaskan mengapa.
     */
    const DIR = mkdtempSync(join(tmpdir(), "nf-admin-"));
    try {
      execFileSync(
        process.execPath,
        [
          "scripts/ops-admin.mjs",
          "tambah",
          "--email",
          "uji@surel.id",
          "--nama",
          "Penguji",
          "--peran",
          "pemilik",
          "--sandi",
          SANDI,
        ],
        {
          env: {
            ...process.env,
            NUSAFLORA_DATA_DIR: DIR,
            SUPABASE_SERVICE_ROLE_KEY: "",
            SUPABASE_URL: "",
          },
          stdio: "pipe",
        },
      );
      const isi = JSON.parse(
        readFileSync(join(DIR, "ops-admins.json"), "utf8"),
      ) as {
        admins: { email: string; password_hash: string; role: string }[];
      };
      expect(isi.admins).toHaveLength(1);
      const a = isi.admins[0]!;
      expect(a.email).toBe("uji@surel.id");
      expect(a.role).toBe("pemilik");
      expect(verifyPassword(SANDI, a.password_hash)).toBe(true);
      expect(verifyPassword("salah-sandi-panjang", a.password_hash)).toBe(
        false,
      );
    } finally {
      rmSync(DIR, { recursive: true, force: true });
    }
  });

  it("menolak kata sandi di bawah 12 karakter", () => {
    const DIR = mkdtempSync(join(tmpdir(), "nf-admin-"));
    try {
      expect(() =>
        execFileSync(
          process.execPath,
          [
            "scripts/ops-admin.mjs",
            "tambah",
            "--email",
            "a@surel.id",
            "--nama",
            "A",
            "--sandi",
            "pendek",
          ],
          {
            env: {
              ...process.env,
              NUSAFLORA_DATA_DIR: DIR,
              SUPABASE_SERVICE_ROLE_KEY: "",
              SUPABASE_URL: "",
            },
            stdio: "pipe",
          },
        ),
      ).toThrow();
    } finally {
      rmSync(DIR, { recursive: true, force: true });
    }
  });
});

describe("token sesi", () => {
  it("token tidak dapat disimpulkan dari hash yang tersimpan", () => {
    const token = buatToken();
    const h = hashToken(token);
    expect(h).not.toContain(token);
    expect(h).toHaveLength(64); // sha256 hex
    // Hash dari token lain berbeda.
    expect(hashToken(buatToken())).not.toBe(h);
  });

  it("setiap token berbeda", () => {
    const semua = new Set(Array.from({ length: 50 }, () => buatToken()));
    expect(semua.size).toBe(50);
  });
});

describe("peran", () => {
  it("pembaca tidak dapat menjalankan tindakan", () => {
    expect(boleh("pembaca", "lihat")).toBe(true);
    expect(boleh("pembaca", "tindakan")).toBe(false);
    expect(boleh("pembaca", "temuan")).toBe(false);
    expect(boleh("pembaca", "admin")).toBe(false);
  });

  it("operator dapat bertindak tetapi tidak mengelola admin", () => {
    expect(boleh("operator", "tindakan")).toBe(true);
    expect(boleh("operator", "temuan")).toBe(true);
    expect(boleh("operator", "admin")).toBe(false);
  });

  it("hanya pemilik yang dapat mengelola admin", () => {
    expect(boleh("pemilik", "admin")).toBe(true);
  });
});

describe("kredensial", () => {
  it("mewajibkan 12 karakter untuk admin (lebih dari warga)", () => {
    const p = periksaKredensial({
      email: "a@surel.id",
      password: "sebelasaja",
    });
    expect(p.map((x) => x.field)).toContain("password");
    expect(
      periksaKredensial({ email: "a@surel.id", password: "duabelasokay" }),
    ).toEqual([]);
  });

  it("menolak surel yang bentuknya jelas salah", () => {
    for (const email of ["bukan-surel", "a@b", "@surel.id", "a b@surel.id"]) {
      expect(
        periksaKredensial({ email, password: "duabelasokay" }).length,
        email,
      ).toBeGreaterThan(0);
    }
  });

  it("menormalkan surel sehingga huruf besar/kecil sama", () => {
    expect(normaliseEmail("  Nama@Surel.ID ")).toBe("nama@surel.id");
  });
});

describe("cookie sesi", () => {
  it("httpOnly dan sameSite selalu menyala", () => {
    const c = opsiCookie();
    expect(c.httpOnly).toBe(true);
    expect(c.sameSite).toBe("lax");
    expect(c.path).toBe("/");
    expect(c.expires.getTime()).toBeGreaterThan(Date.now());
  });

  it("berlaku 12 jam — cukup untuk sehari, cukup pendek bila bocor", () => {
    const now = new Date("2026-12-01T00:00:00.000Z");
    expect(sesiBerakhir(now).toISOString()).toBe("2026-12-01T12:00:00.000Z");
    expect(SESI_JAM).toBe(12);
    expect(COOKIE_ADMIN).toBe("nf_ops");
  });

  it("tidak dapat dipakai lintas aplikasi: nama cookie khusus", () => {
    // Cookie akun warga memakai nama lain; mencampurnya akan membuat sesi
    // warga berlaku di dashboard.
    expect(COOKIE_ADMIN).not.toBe("nf_session");
  });
});
