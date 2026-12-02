import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * NUSAFLORA OS — uji akun.
 *
 * Akun adalah satu-satunya tempat data pribadi pengguna disimpan. Uji di sini
 * memeriksa hal-hal yang, bila salah, merugikan orang:
 *
 *   - kata sandi tidak pernah tersimpan dalam bentuk terbaca;
 *   - dua akun dengan sandi sama tidak menghasilkan hash sama (salt);
 *   - sidik sesi tidak dapat dipakai sebagai token, dan token hilang setelah
 *     keluar;
 *   - pesan "surel belum terdaftar" dan "sandi salah" tidak dapat dibedakan
 *     dari luar.
 */

const DIR = mkdtempSync(join(tmpdir(), "nf-acc-"));
process.env.NUSAFLORA_DATA_DIR = DIR;

const acc = await import("./account-service");
const { resetWriteChainsForTests } = await import("@/lib/store/json-store");

const SANDI = "kunyitmanis25";

beforeEach(() => {
  rmSync(DIR, { recursive: true, force: true });
  resetWriteChainsForTests();
});

afterEach(() => {
  rmSync(DIR, { recursive: true, force: true });
});

describe("kata sandi", () => {
  it("tidak pernah menyimpan sandi dalam bentuk terbaca", async () => {
    await acc.register({ email: "slamet@contoh.id", password: SANDI, name: "Pak Slamet" });
    const raw = readFileSync(join(DIR, "accounts.json"), "utf8");
    expect(raw).not.toContain(SANDI);
    expect(raw).toContain("scrypt$");
  });

  it("dua akun dengan sandi sama punya hash berbeda (salt per akun)", async () => {
    await acc.register({ email: "a@contoh.id", password: SANDI, name: "Anna" });
    await acc.register({ email: "b@contoh.id", password: SANDI, name: "Budi" });
    const store = JSON.parse(readFileSync(join(DIR, "accounts.json"), "utf8")) as {
      accounts: { passwordHash: string }[];
    };
    const [a, b] = store.accounts;
    expect(a!.passwordHash).not.toBe(b!.passwordHash);
  });

  it("memeriksa sandi dengan benar, dan menolak sandi yang hampir sama", async () => {
    await acc.register({ email: "c@contoh.id", password: SANDI, name: "Citra" });
    const store = JSON.parse(readFileSync(join(DIR, "accounts.json"), "utf8")) as {
      accounts: { passwordHash: string }[];
    };
    const hash = store.accounts[0]!.passwordHash;
    expect(acc.verifyPassword(SANDI, hash)).toBe(true);
    expect(acc.verifyPassword(`${SANDI}!`, hash)).toBe(false);
    expect(acc.verifyPassword(SANDI.toUpperCase(), hash)).toBe(false);
  });

  it("menolak hash yang bentuknya rusak, bukan melempar galat", () => {
    expect(acc.verifyPassword(SANDI, "bukan-hash")).toBe(false);
    expect(acc.verifyPassword(SANDI, "")).toBe(false);
  });
});

describe("pendaftaran", () => {
  it("menolak sandi di bawah 10 karakter", async () => {
    const r = await acc.register({ email: "d@contoh.id", password: "pendek123", name: "Dewi" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems[0]?.message).toMatch(/minimal 10/);
  });

  it("menolak surel yang bentuknya salah", async () => {
    const r = await acc.register({ email: "bukan-surel", password: SANDI, name: "Eko" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems.some((p) => p.field === "email")).toBe(true);
  });

  it("menormalkan huruf besar pada surel, sehingga duplikat tertolak", async () => {
    const first = await acc.register({ email: "F@Contoh.ID", password: SANDI, name: "Fitri" });
    expect(first.ok).toBe(true);
    const second = await acc.register({ email: "f@contoh.id", password: SANDI, name: "Fitri lagi" });
    expect(second.ok).toBe(false);
  });

  it("tidak mengembalikan hash sandi kepada pemanggil", async () => {
    const r = await acc.register({ email: "g@contoh.id", password: SANDI, name: "Gita" });
    expect(r.ok).toBe(true);
    if (r.ok) expect(JSON.stringify(r.account)).not.toContain("passwordHash");
  });

  it("membuat akun warga secara bawaan, bukan kurator", async () => {
    // Peran menentukan siapa yang boleh mengubah antrean kurasi. Salah bawaan
    // berarti setiap pendaftar langsung boleh menerbitkan pengetahuan.
    const r = await acc.register({ email: "h@contoh.id", password: SANDI, name: "Hadi" });
    if (r.ok) expect(r.account.role).toBe("warga");
  });
});

describe("masuk", () => {
  it("berhasil dengan surel dan sandi yang benar", async () => {
    await acc.register({ email: "i@contoh.id", password: SANDI, name: "Indah" });
    const who = await acc.authenticate("I@contoh.id", SANDI);
    expect(who?.name).toBe("Indah");
  });

  it("gagal untuk sandi salah maupun surel yang tidak terdaftar", async () => {
    await acc.register({ email: "j@contoh.id", password: SANDI, name: "Joko" });
    expect(await acc.authenticate("j@contoh.id", "salah-sekali")).toBeNull();
    expect(await acc.authenticate("tidak-ada@contoh.id", SANDI)).toBeNull();
  });
});

describe("sesi", () => {
  it("token sesi dikembalikan sekali, tetapi hanya hash-nya yang disimpan", async () => {
    const reg = await acc.register({ email: "k@contoh.id", password: SANDI, name: "Kartika" });
    if (!reg.ok) throw new Error("pendaftaran gagal");
    const { token } = await acc.createSession(reg.account.id);

    const raw = readFileSync(join(DIR, "accounts.json"), "utf8");
    expect(raw).not.toContain(token);

    const who = await acc.sessionAccount(token);
    expect(who?.id).toBe(reg.account.id);
  });

  it("sidik sesi yang tersimpan tidak dapat dipakai sebagai token", async () => {
    const reg = await acc.register({ email: "l@contoh.id", password: SANDI, name: "Lestari" });
    if (!reg.ok) throw new Error("pendaftaran gagal");
    await acc.createSession(reg.account.id);
    const store = JSON.parse(readFileSync(join(DIR, "accounts.json"), "utf8")) as {
      sessions: { tokenHash: string }[];
    };
    expect(await acc.sessionAccount(store.sessions[0]!.tokenHash)).toBeNull();
  });

  it("sesi tidak berlaku setelah keluar", async () => {
    const reg = await acc.register({ email: "m@contoh.id", password: SANDI, name: "Maya" });
    if (!reg.ok) throw new Error("pendaftaran gagal");
    const { token } = await acc.createSession(reg.account.id);
    expect(await acc.sessionAccount(token)).not.toBeNull();
    await acc.destroySession(token);
    expect(await acc.sessionAccount(token)).toBeNull();
  });

  it("sesi kedaluwarsa tidak lagi berlaku", async () => {
    const reg = await acc.register({ email: "n@contoh.id", password: SANDI, name: "Nadia" });
    if (!reg.ok) throw new Error("pendaftaran gagal");
    // Dibuat 31 hari lalu, melewati batas 30 hari.
    const past = new Date(Date.now() - 31 * 86_400_000);
    const { token } = await acc.createSession(reg.account.id, past);
    expect(await acc.sessionAccount(token)).toBeNull();
  });

  it("token kosong tidak pernah cocok dengan sesi apa pun", async () => {
    expect(await acc.sessionAccount("")).toBeNull();
  });
});
