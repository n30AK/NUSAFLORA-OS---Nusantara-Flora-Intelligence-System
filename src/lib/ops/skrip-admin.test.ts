import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/*
 * Penjaga untuk `scripts/ops-admin.mjs` — satu-satunya jalan lahirnya akun
 * pengelola. Skrip ini tidak diimpor kode mana pun, jadi tidak ada tipe atau
 * impor yang akan menangkap kerusakannya; satu-satunya cara tahu ia bekerja
 * adalah menjalankannya.
 *
 * Kerusakan yang dijaga di sini nyata dan pernah terjadi: `question()` pada
 * stdin yang bukan terminal tidak pernah memanggil balik. Skrip menggantung
 * selamanya dengan satu-satunya keluaran berupa peringatan Node tentang
 * top-level await — tanpa satu kata pun yang memberi tahu apa yang salah.
 * Orang akan mengira basis datanya macet, lalu menebak-nebak.
 */

const AKAR = process.cwd();
const SKRIP = join(AKAR, "scripts", "ops-admin.mjs");

function jalankan(
  argumen: string[],
  env: Record<string, string> = {},
): { kode: number | null; keluaran: string; batasWaktu: boolean } {
  const hasil = spawnSync(process.execPath, [SKRIP, ...argumen], {
    cwd: AKAR,
    env: { ...process.env, ...env },
    input: "",
    encoding: "utf8",
    timeout: 15_000,
  });
  return {
    kode: hasil.status,
    keluaran: `${hasil.stdout ?? ""}${hasil.stderr ?? ""}`,
    batasWaktu: hasil.signal === "SIGTERM",
  };
}

describe("scripts/ops-admin.mjs", () => {
  it("berhenti dengan pesan jelas bila prompt sandi tidak punya terminal", () => {
    const data = mkdtempSync(join(tmpdir(), "nf-tanpa-tty-"));
    try {
      const { kode, keluaran, batasWaktu } = jalankan(
        [
          "tambah",
          "--email",
          "tanpa-tty@contoh.id",
          "--nama",
          "Tanpa TTY",
          "--peran",
          "pembaca",
        ],
        { NUSAFLORA_DATA_DIR: data },
      );

      // Inti penjaganya: TIDAK menggantung.
      expect(batasWaktu).toBe(false);
      expect(kode).toBe(1);
      expect(keluaran).toContain("memerlukan terminal");
      expect(keluaran).toContain("NF_ADMIN_PASSWORD");

      // Dan yang penting: tidak ada akun yang setengah jadi.
      expect(existsSync(join(data, "ops-admins.json"))).toBe(false);
    } finally {
      rmSync(data, { recursive: true, force: true });
    }
  }, 30_000);

  it("membuat akun lewat NF_ADMIN_PASSWORD saat tidak ada terminal", () => {
    const data = mkdtempSync(join(tmpdir(), "nf-dengan-env-"));
    try {
      const { kode, keluaran } = jalankan(
        [
          "tambah",
          "--email",
          "lewat-env@contoh.id",
          "--nama",
          "Lewat Env",
          "--peran",
          "pemilik",
        ],
        {
          NUSAFLORA_DATA_DIR: data,
          NF_ADMIN_PASSWORD: "sandi-uji-panjang-2026",
          // Pastikan tidak menyentuh Supabase walau variabelnya ada di shell.
          SUPABASE_URL: "",
          SUPABASE_SERVICE_ROLE_KEY: "",
        },
      );

      expect(kode).toBe(0);
      expect(keluaran).toContain("Akun admin dibuat");

      const isi = JSON.parse(
        readFileSync(join(data, "ops-admins.json"), "utf8"),
      ) as { admins: { email: string; role: string; password_hash: string }[] };
      const akun = isi.admins.find((a) => a.email === "lewat-env@contoh.id");

      expect(akun?.role).toBe("pemilik");
      // Kata sandi mentah tidak boleh tersimpan di mana pun.
      expect(JSON.stringify(isi)).not.toContain("sandi-uji-panjang-2026");
      expect(akun?.password_hash.startsWith("scrypt$")).toBe(true);
    } finally {
      rmSync(data, { recursive: true, force: true });
    }
  }, 30_000);

  it("menolak kata sandi di bawah 12 karakter", () => {
    const data = mkdtempSync(join(tmpdir(), "nf-pendek-"));
    try {
      const { kode, keluaran } = jalankan(
        [
          "tambah",
          "--email",
          "pendek@contoh.id",
          "--nama",
          "Pendek",
          "--peran",
          "pembaca",
        ],
        {
          NUSAFLORA_DATA_DIR: data,
          NF_ADMIN_PASSWORD: "pendek",
          SUPABASE_URL: "",
          SUPABASE_SERVICE_ROLE_KEY: "",
        },
      );

      expect(kode).toBe(1);
      expect(keluaran).toContain("minimal 12 karakter");
      expect(existsSync(join(data, "ops-admins.json"))).toBe(false);
    } finally {
      rmSync(data, { recursive: true, force: true });
    }
  }, 30_000);
});
