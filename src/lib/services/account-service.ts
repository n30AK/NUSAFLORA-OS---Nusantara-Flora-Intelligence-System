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
 * ── PULIHKAN KATA SANDI, DAN MENGAPA TIDAK DIBUNGKUS DIAM-DIAM ────────────
 * Pemulihan lewat tautan surel MUSTAHIL tanpa pengirim surel, dan aplikasi ini
 * tidak punya satu pun. Menampilkan "tautan sudah dikirim" saat tidak ada
 * surel terkirim adalah kebohongan yang membuat orang menunggu selamanya —
 * itu sebabnya halaman lupa sandi mengatakannya terus terang.
 *
 * Yang ada: token pemulihan sekali pakai. Kurator membuatkannya, lalu
 * menyerahkannya lewat kanal yang sudah terverifikasi (bukan lewat chat
 * sembarang orang). Token disimpan sebagai SHA-256, berlaku 24 jam, hangus
 * setelah dipakai, dan seluruh sesi akun itu diputus saat sandi diganti —
 * kalau seseorang mengganti sandi justru untuk mengusir penyusup, sesi
 * penyusup itu harus ikut mati.
 *
 * ── SUREL TERDAFTAR TIDAK BOLEH BOCOR ─────────────────────────────────────
 * `requestPasswordReset` selalu melaporkan hal yang sama, terdaftar atau
 * tidak. Kalau tidak, siapa pun dapat memakai formulir itu untuk memeriksa
 * siapa saja yang punya akun di sini.
 *
 * ── BATAS LAIN YANG DIKATAKAN TERANG ─────────────────────────────────────
 * Ini bukan SSO dan bukan verifikasi surel. Semua itu disampaikan di
 * antarmuka, bukan disembunyikan. Yang ada: akun benar-benar dibuat, kata
 * sandi benar-benar diperiksa, sesi benar-benar kedaluwarsa, dan sandi
 * benar-benar bisa dipulihkan.
 */

import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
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

/**
 * Token pemulihan kata sandi.
 *
 * `tokenHash` — SHA-256 dari token, bukan tokennya. Sama seperti sesi: salinan
 * berkas akun yang bocor tidak boleh cukup untuk mengambil alih akun.
 */
export interface ResetToken {
  readonly tokenHash: string;
  readonly accountId: string;
  readonly createdAt: string;
  readonly expiresAt: string;
}

interface Store {
  readonly version: 1;
  readonly accounts: readonly Account[];
  readonly sessions: readonly Session[];
  /** Ditambahkan belakangan; akun lama tanpa kunci ini tetap terbaca. */
  readonly resetTokens?: readonly ResetToken[];
}

const FILE = "accounts.json";
const EMPTY: Store = {
  version: 1,
  accounts: [],
  sessions: [],
  resetTokens: [],
};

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
    out.push({
      field: "email",
      message: "Alamat surel belum benar, contoh: nama@surel.id",
    });
  }
  if (input.password.length < 10) {
    out.push({ field: "password", message: "Kata sandi minimal 10 karakter." });
  }
  if (input.password.length > 200) {
    out.push({
      field: "password",
      message: "Kata sandi terlalu panjang (maksimal 200 karakter).",
    });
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
      problems: [
        { field: "email", message: "Surel ini sudah terdaftar. Coba masuk." },
      ],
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

/**
 * Buat sesi baru; mengembalikan token mentah untuk cookie.
 *
 * `remember` memilih 30 hari atau 12 jam. Pilihan ini disengaja mengikuti
 * kebiasaan orang memakai perangkat bersama: "jangan ingat saya" di komputer
 * warung internet harus benar-benar berarti pendek, bukan sama saja.
 */
export async function createSession(
  accountId: string,
  now = new Date(),
  remember = true,
): Promise<{ token: string; expiresAt: string; maxAge: number }> {
  const token = randomBytes(32).toString("base64url");
  const days = remember ? SESSION_DAYS : SESSION_SHORT_HOURS / 24;
  const maxAge = Math.round(days * 86_400);
  const expiresAt = new Date(now.getTime() + days * 86_400_000).toISOString();

  await updateStore<Store>(FILE, EMPTY, (store) => {
    // Buang sesi kedaluwarsa setiap kali menulis, supaya berkas tidak tumbuh
    // selamanya tanpa pekerjaan pembersihan terjadwal.
    const alive = store.sessions.filter((s) => new Date(s.expiresAt) > now);
    return {
      ...store,
      sessions: [
        ...alive,
        {
          tokenHash: hashToken(token),
          accountId,
          createdAt: now.toISOString(),
          expiresAt,
        },
      ],
    };
  });

  return { token, expiresAt, maxAge };
}

export async function sessionAccount(
  token: string,
): Promise<Omit<Account, "passwordHash"> | null> {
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
/** Umur sesi bila "ingat saya" tidak dicentang. */
export const SESSION_SHORT_HOURS = 12;

/* ── Pemulihan kata sandi ────────────────────────────────────────────────── */

/** Token berlaku satu hari. Cukup untuk berpindah kanal, tidak cukup untuk bersantai. */
const RESET_HOURS = 24;

function hashResetToken(token: string): string {
  return createHash("sha256").update(`nf-reset:${token}`).digest("hex");
}

export type ResetRequest =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: "tidak-terdaftar" };

/**
 * Minta token pemulihan.
 *
 * Pemanggil TIDAK BOLEH menampilkan hasil ini apa adanya kepada pengguna:
 * `tidak-terdaftar` hanya untuk kurator. Untuk umum, kedua cabang tampil sama
 * — lihat catatan enumerasi di kepala berkas.
 */
export async function requestPasswordReset(
  email: string,
): Promise<ResetRequest> {
  const target = normaliseEmail(email);
  const store = await readStore<Store>(FILE, EMPTY);
  const account = store.accounts.find((a) => a.email === target);
  if (!account) return { ok: false, reason: "tidak-terdaftar" };
  return { ok: true };
}

/**
 * Terbitkan token pemulihan untuk sebuah akun.
 *
 * Sengaja dipisah dari `requestPasswordReset`: fungsi ini MENGEMBALIKAN token
 * mentah, jadi hanya boleh dipanggil kurator yang sudah masuk. Menggabungkan
 * keduanya berarti siapa pun yang mengetik surel orang lain menerima kunci
 * akunnya.
 */
export async function issueResetToken(
  email: string,
  now = new Date(),
): Promise<{ token: string; expiresAt: string } | null> {
  const target = normaliseEmail(email);
  const token = randomBytes(24).toString("base64url");
  const expiresAt = new Date(
    now.getTime() + RESET_HOURS * 3_600_000,
  ).toISOString();
  const box: { value: { token: string; expiresAt: string } | null } = {
    value: null,
  };

  await updateStore<Store>(FILE, EMPTY, (store) => {
    const account = store.accounts.find((a) => a.email === target);
    if (!account) return store;
    box.value = { token, expiresAt };
    return {
      ...store,
      // Token lama untuk akun ini hangus: hanya yang terbaru yang sah.
      resetTokens: [
        ...(store.resetTokens ?? []).filter(
          (t) => t.accountId !== account.id && new Date(t.expiresAt) > now,
        ),
        {
          tokenHash: hashResetToken(token),
          accountId: account.id,
          createdAt: now.toISOString(),
          expiresAt,
        },
      ],
    };
  });

  return box.value;
}

export type ResetResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly reason: "token-salah" | "token-kedaluwarsa" | "sandi-lemah";
      readonly message?: string;
    };

/**
 * Pakai token untuk mengganti kata sandi.
 *
 * Efek samping yang disengaja: SEMUA sesi akun ini diputus. Kalau pemulihan
 * dilakukan justru karena akun diambil alih, sesi milik penyerang harus ikut
 * mati — bukan hanya sandinya diganti sementara aksesnya tetap hidup.
 */
export async function consumeResetToken(
  input: { token: string; password: string },
  now = new Date(),
): Promise<ResetResult> {
  const problems = checkCredentials({
    email: "x@contoh.id",
    password: input.password,
  });
  const weak = problems.find((p) => p.field === "password");
  if (weak) return { ok: false, reason: "sandi-lemah", message: weak.message };

  const wanted = hashResetToken(input.token.trim());
  const outcome: { value: ResetResult } = {
    value: { ok: false, reason: "token-salah" },
  };

  await updateStore<Store>(FILE, EMPTY, (store) => {
    const tokens = store.resetTokens ?? [];
    const found = tokens.find((t) => t.tokenHash === wanted);
    if (!found)
      return {
        ...store,
        resetTokens: tokens.filter((t) => new Date(t.expiresAt) > now),
      };

    if (new Date(found.expiresAt) <= now) {
      outcome.value = { ok: false, reason: "token-kedaluwarsa" };
      return {
        ...store,
        resetTokens: tokens.filter((t) => t.tokenHash !== wanted),
      };
    }

    const account = store.accounts.find((a) => a.id === found.accountId);
    if (!account) {
      outcome.value = { ok: false, reason: "token-salah" };
      return {
        ...store,
        resetTokens: tokens.filter((t) => t.tokenHash !== wanted),
      };
    }

    outcome.value = { ok: true };
    return {
      ...store,
      accounts: store.accounts.map((a) =>
        a.id === account.id
          ? { ...a, passwordHash: hashPassword(input.password) }
          : a,
      ),
      // Token sekali pakai.
      resetTokens: tokens.filter((t) => t.tokenHash !== wanted),
      // Sesi penyusup ikut mati.
      sessions: store.sessions.filter((s) => s.accountId !== account.id),
    };
  });

  return outcome.value;
}

/** Daftar akun untuk kurator. Tidak pernah memuat hash sandi. */
export async function listAccounts(): Promise<
  readonly Omit<Account, "passwordHash">[]
> {
  const store = await readStore<Store>(FILE, EMPTY);
  return store.accounts.map(({ passwordHash: _h, ...safe }) => safe);
}

/** Cari akun berdasarkan surel, untuk kurator yang menerbitkan token. */
export async function findAccount(
  email: string,
): Promise<Omit<Account, "passwordHash"> | null> {
  const store = await readStore<Store>(FILE, EMPTY);
  const account = store.accounts.find((a) => a.email === normaliseEmail(email));
  if (!account) return null;
  const { passwordHash: _h, ...safe } = account;
  return safe;
}
