/**
 * NUSAFLORA OS — akun dan sesi.
 *
 * ── YANG DIPAKAI, DAN YANG TIDAK ──────────────────────────────────────────
 * Kata sandi di-hash dengan `scrypt` (bawaan Node, tanpa dependensi). scrypt
 * dipilih, bukan SHA-256, karena ia lambat secara sengaja: penyerang yang
 * mencuri berkas akun tidak dapat menebak miliaran kata sandi per detik.
 * Setiap kata sandi punya salt acak 16 bita sendiri.
 *
 * Sesi disimpan sebagai token acak 32 bita. Yang ditulis ke penyimpanan hanya
 * SHA-256 dari token itu — sama seperti kata sandi, supaya salinan berkas
 * sesi tidak dapat dipakai untuk masuk. Cookie berisi token mentah, `httpOnly`,
 * sehingga skrip di halaman tidak dapat membacanya.
 *
 * ── BATAS YANG DIKATAKAN TERANG ───────────────────────────────────────────
 * Ini bukan SSO, bukan verifikasi surel, dan tidak ada pemulihan kata sandi
 * lewat surel (aplikasi belum mengirim surel). Semua itu disampaikan di
 * antarmuka, bukan disembunyikan. Yang ada: akun benar-benar dibuat, kata
 * sandi benar-benar diperiksa, dan sesi benar-benar kedaluwarsa.
 */

import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { readStore, updateStore } from "@/lib/store/json-store";

export interface Account {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  /** Format: `scrypt$N$r$p$salt$hash` (base64). Tidak pernah berisi sandi. */
  readonly passwordHash: string;
  readonly createdAt: string;
  readonly role: "warga" | "kurator";
}

export interface Session {
  /** SHA-256 dari token cookie. Token mentah tidak pernah disimpan. */
  readonly tokenHash: string;
  readonly accountId: string;
  readonly createdAt: string;
  readonly expiresAt: string;
}

interface Store {
  readonly version: 1;
  readonly accounts: readonly Account[];
  readonly sessions: readonly Session[];
}

const FILE = "accounts.json";
const EMPTY: Store = { version: 1, accounts: [], sessions: [] };

const SESSION_DAYS = 30;
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 } as const;

/* ── Kata sandi ──────────────────────────────────────────────────────────── */

function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, SCRYPT.keylen, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

/**
 * Periksa kata sandi terhadap hash tersimpan.
 *
 * Perbandingan memakai `timingSafeEqual`, bukan `===`: perbandingan string
 * biasa berhenti di bita pertama yang berbeda, dan selisih waktunya dapat
 * dipakai menebak hash. Ini bukan teori — serangan itu bernama timing attack
 * dan sudah lama berhasil pada sistem nyata.
 */
export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, hashB64] = parts;
  const salt = Buffer.from(saltB64!, "base64");
  const expected = Buffer.from(hashB64!, "base64");
  const actual = scryptSync(password, salt, expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
  });
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/* ── Validasi ────────────────────────────────────────────────────────────── */

export interface CredentialProblem {
  readonly field: "email" | "password" | "name";
  readonly message: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Aturan kata sandi.
 *
 * Panjang minimum 10, bukan 8: NIST SP 800-63B menyarankan panjang di atas
 * kerumitan simbol, karena orang mengingat "kunyitmanis25" lebih baik
 * daripada "K7#p". Tidak ada syarat simbol wajib — syarat seperti itu
 * mendorong orang memakai pola yang mudah ditebak.
 */
export function checkCredentials(input: {
  email: string;
  password: string;
  name?: string;
}): readonly CredentialProblem[] {
  const out: CredentialProblem[] = [];
  if (!EMAIL_RE.test(input.email.trim())) {
    out.push({ field: "email", message: "Alamat surel belum benar, contoh: nama@surel.id" });
  }
  if (input.password.length < 10) {
    out.push({ field: "password", message: "Kata sandi minimal 10 karakter." });
  }
  if (input.password.length > 200) {
    out.push({ field: "password", message: "Kata sandi terlalu panjang (maksimal 200 karakter)." });
  }
  if (input.name !== undefined) {
    const n = input.name.trim();
    if (n.length < 2 || n.length > 60) {
      out.push({ field: "name", message: "Nama panggilan 2–60 karakter." });
    }
  }
  return out;
}

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

/* ── Akun ────────────────────────────────────────────────────────────────── */

export type RegisterResult =
  | { readonly ok: true; readonly account: Omit<Account, "passwordHash"> }
  | { readonly ok: false; readonly problems: readonly CredentialProblem[] };

export async function register(input: {
  email: string;
  password: string;
  name: string;
}): Promise<RegisterResult> {
  const problems = checkCredentials(input);
  if (problems.length) return { ok: false, problems };

  const email = normaliseEmail(input.email);
  // Wadah eksplisit: TypeScript menyempitkan variabel yang diisi di dalam
  // closure menjadi `never` setelah pemeriksaan `if (!created)`.
  const box: { value: Account | null } = { value: null };

  await updateStore<Store>(FILE, EMPTY, (store) => {
    // Surel unik. Dicek di dalam rantai tulis, bukan sebelumnya: dua
    // pendaftaran bersamaan dengan surel sama tidak boleh sama-sama lolos.
    if (store.accounts.some((a) => a.email === email)) return store;
    box.value = {
      id: `ak-${randomBytes(8).toString("hex")}`,
      email,
      name: input.name.trim(),
      passwordHash: hashPassword(input.password),
      createdAt: new Date().toISOString(),
      role: "warga",
    };
    return { ...store, accounts: [...store.accounts, box.value] };
  });

  const created = box.value;
  if (!created) {
    return {
      ok: false,
      problems: [{ field: "email", message: "Surel ini sudah terdaftar. Coba masuk." }],
    };
  }
  const safe: Omit<Account, "passwordHash"> = {
    id: created.id,
    email: created.email,
    name: created.name,
    createdAt: created.createdAt,
    role: created.role,
  };
  return { ok: true, account: safe };
}

export async function authenticate(
  email: string,
  password: string,
): Promise<Omit<Account, "passwordHash"> | null> {
  const store = await readStore<Store>(FILE, EMPTY);
  const account = store.accounts.find((a) => a.email === normaliseEmail(email));
  // Tetap jalankan scrypt walau akun tidak ada, supaya waktu jawab untuk
  // "surel tidak terdaftar" dan "sandi salah" tidak dapat dibedakan.
  const hash = account?.passwordHash ?? hashPassword("padanan-waktu-tetap");
  const match = verifyPassword(password, hash);
  if (!account || !match) return null;
  const { passwordHash: _hash, ...safe } = account;
  return safe;
}

/* ── Sesi ────────────────────────────────────────────────────────────────── */

function hashToken(token: string): string {
  return createHash("sha256").update(`nf-session:${token}`).digest("hex");
}

/** Buat sesi baru; mengembalikan token mentah untuk cookie. */
export async function createSession(
  accountId: string,
  now = new Date(),
): Promise<{ token: string; expiresAt: string }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 86_400_000).toISOString();

  await updateStore<Store>(FILE, EMPTY, (store) => {
    // Buang sesi kedaluwarsa setiap kali menulis, supaya berkas tidak tumbuh
    // selamanya tanpa pekerjaan pembersihan terjadwal.
    const alive = store.sessions.filter((s) => new Date(s.expiresAt) > now);
    return {
      ...store,
      sessions: [
        ...alive,
        { tokenHash: hashToken(token), accountId, createdAt: now.toISOString(), expiresAt },
      ],
    };
  });

  return { token, expiresAt };
}

export async function sessionAccount(token: string): Promise<Omit<Account, "passwordHash"> | null> {
  if (!token) return null;
  const store = await readStore<Store>(FILE, EMPTY);
  const session = store.sessions.find((s) => s.tokenHash === hashToken(token));
  if (!session) return null;
  if (new Date(session.expiresAt) <= new Date()) return null;
  const account = store.accounts.find((a) => a.id === session.accountId);
  if (!account) return null;
  const { passwordHash: _hash, ...safe } = account;
  return safe;
}

export async function destroySession(token: string): Promise<void> {
  if (!token) return;
  const target = hashToken(token);
  await updateStore<Store>(FILE, EMPTY, (store) => ({
    ...store,
    sessions: store.sessions.filter((s) => s.tokenHash !== target),
  }));
}

export const SESSION_COOKIE = "nf_sesi";
export const SESSION_MAX_AGE = SESSION_DAYS * 86_400;
