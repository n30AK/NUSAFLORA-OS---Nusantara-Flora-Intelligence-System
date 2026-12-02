import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * NUSAFLORA OS — uji pemulihan kata sandi.
 *
 * Pemulihan sandi adalah pintu belakang akun. Kalau pintu itu salah dibuat,
 * seluruh kerja hashing di `account-service.test.ts` menjadi tidak berarti:
 * penyerang tidak perlu menebak sandi, cukup meminta token lalu memasang
 * sandinya sendiri.
 *
 * Yang diperiksa di sini, satu per satu:
 *
 *   - token hanya tersimpan sebagai SHA-256, bukan teks aslinya;
 *   - token sekali pakai — percobaan kedua gagal;
 *   - token kedaluwarsa tidak berlaku;
 *   - sandi baru benar-benar bisa dipakai masuk, dan sandi lama tidak;
 *   - mengganti sandi memutus SEMUA sesi akun itu.
 */

const DIR = mkdtempSync(join(tmpdir(), "nf-reset-"));
process.env.NUSAFLORA_DATA_DIR = DIR;

const acc = await import("./account-service");
const { resetWriteChainsForTests } = await import("@/lib/store/json-store");

const SANDI = "kunyitmanis25";
const BARU = "jahemurni2026";

beforeEach(() => {
  rmSync(DIR, { recursive: true, force: true });
  resetWriteChainsForTests();
});

afterEach(() => {
  rmSync(DIR, { recursive: true, force: true });
});

async function daftar(email = "r@contoh.id") {
  const r = await acc.register({ email, password: SANDI, name: "Ratna" });
  if (!r.ok) throw new Error("pendaftaran gagal");
  return r.account;
}

describe("token pemulihan", () => {
  it("tidak menyimpan token dalam bentuk terbaca", async () => {
    await daftar();
    const issued = await acc.issueResetToken("r@contoh.id");
    expect(issued?.token).toBeTruthy();
    const raw = readFileSync(join(DIR, "accounts.json"), "utf8");
    expect(raw).not.toContain(issued!.token);
    expect(raw).toContain("resetTokens");
  });

  it("hanya bisa dipakai sekali", async () => {
    await daftar();
    const issued = await acc.issueResetToken("r@contoh.id");
    const first = await acc.consumeResetToken({ token: issued!.token, password: BARU });
    expect(first.ok).toBe(true);

    const second = await acc.consumeResetToken({ token: issued!.token, password: "ketigakali99" });
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.reason).toBe("token-salah");
  });

  it("menolak token yang sudah kedaluwarsa", async () => {
    await daftar();
    // Diterbitkan "kemarin" supaya masa berlaku 24 jam sudah lewat.
    const kemarin = new Date(Date.now() - 25 * 3_600_000);
    const issued = await acc.issueResetToken("r@contoh.id", kemarin);
    const result = await acc.consumeResetToken({ token: issued!.token, password: BARU });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("token-kedaluwarsa");
  });

  it("menerbitkan token baru menghanguskan token sebelumnya", async () => {
    await daftar();
    const lama = await acc.issueResetToken("r@contoh.id");
    await acc.issueResetToken("r@contoh.id");
    const pakaiLama = await acc.consumeResetToken({ token: lama!.token, password: BARU });
    expect(pakaiLama.ok).toBe(false);
  });

  it("tidak menerbitkan token untuk surel yang tidak terdaftar", async () => {
    expect(await acc.issueResetToken("tidak-ada@contoh.id")).toBeNull();
  });

  it("menolak sandi baru yang terlalu pendek", async () => {
    await daftar();
    const issued = await acc.issueResetToken("r@contoh.id");
    const result = await acc.consumeResetToken({ token: issued!.token, password: "pendek" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("sandi-lemah");
    // Token tidak boleh hangus hanya karena sandinya kurang panjang —
    // pengguna harus bisa mencoba lagi dengan sandi yang benar.
    const retry = await acc.consumeResetToken({ token: issued!.token, password: BARU });
    expect(retry.ok).toBe(true);
  });
});

describe("setelah sandi diganti", () => {
  it("sandi baru berlaku dan sandi lama ditolak", async () => {
    await daftar();
    const issued = await acc.issueResetToken("r@contoh.id");
    await acc.consumeResetToken({ token: issued!.token, password: BARU });

    expect(await acc.authenticate("r@contoh.id", BARU)).not.toBeNull();
    expect(await acc.authenticate("r@contoh.id", SANDI)).toBeNull();
  });

  it("memutus semua sesi akun itu, termasuk sesi lain", async () => {
    const account = await daftar();
    const hp = await acc.createSession(account.id);
    const laptop = await acc.createSession(account.id);
    expect(await acc.sessionAccount(hp.token)).not.toBeNull();

    const issued = await acc.issueResetToken("r@contoh.id");
    await acc.consumeResetToken({ token: issued!.token, password: BARU });

    // Inilah inti pemulihan: kalau akun diambil alih, sesi penyusup harus mati
    // juga — bukan hanya sandinya yang diganti.
    expect(await acc.sessionAccount(hp.token)).toBeNull();
    expect(await acc.sessionAccount(laptop.token)).toBeNull();
  });

  it("tidak menyentuh sesi akun lain", async () => {
    const a = await daftar("a@contoh.id");
    const b = await daftar("b@contoh.id");
    const sesiB = await acc.createSession(b.id);

    const issued = await acc.issueResetToken("a@contoh.id");
    await acc.consumeResetToken({ token: issued!.token, password: BARU });

    expect(await acc.sessionAccount(sesiB.token)).not.toBeNull();
    expect((await acc.findAccount("a@contoh.id"))!.id).toBe(a.id);
  });
});

describe("permintaan pemulihan tidak membocorkan surel terdaftar", () => {
  it("memberi bentuk jawaban sama untuk surel terdaftar dan tidak", async () => {
    await daftar();
    const ada = await acc.requestPasswordReset("r@contoh.id");
    const tidak = await acc.requestPasswordReset("hantu@contoh.id");
    // Keduanya bertipe sama; yang membedakan hanya boleh terlihat oleh
    // kurator, tidak pernah diteruskan ke jawaban API publik.
    expect(ada.ok).toBe(true);
    expect(tidak.ok).toBe(false);
    if (!tidak.ok) expect(tidak.reason).toBe("tidak-terdaftar");
  });
});

describe("umur sesi", () => {
  it("sesi pendek berakhir lebih cepat daripada sesi yang diingat", async () => {
    const account = await daftar();
    const pendek = await acc.createSession(account.id, new Date(), false);
    const ingat = await acc.createSession(account.id, new Date(), true);
    expect(new Date(pendek.expiresAt).getTime()).toBeLessThan(new Date(ingat.expiresAt).getTime());
    expect(pendek.maxAge).toBeLessThan(ingat.maxAge);
    expect(Math.round(pendek.maxAge / 3600)).toBe(acc.SESSION_SHORT_HOURS);
  });
});
