/**
 * NUSAFLORA OS — autentikasi dashboard admin.
 *
 * ── MENGAPA AKUN TERPISAH ─────────────────────────────────────────────────
 * Admin dashboard bukan "warga dengan izin lebih". Ia peran yang berbeda:
 * dapat melihat angka pemakaian, menjalankan tindakan, dan menutup temuan.
 * Menyatukannya dengan tabel akun warga berarti satu celah di salah satunya
 * membuka keduanya. Karena itu tabel sendiri (`ops_admins`), sesi sendiri
 * (`ops_sessions`), dan cookie sendiri.
 *
 * ── YANG TIDAK ADA DI SINI, DAN KENAPA ────────────────────────────────────
 * Tidak ada pendaftaran mandiri. Akun admin dibuat dari sisi server
 * (`scripts/ops-admin.mjs`) memakai kunci service role. Dashboard tidak
 * pernah menawarkan "daftar sebagai admin" — satu-satunya cara akun itu lahir
 * adalah seseorang dengan akses ke rahasia server memutuskan demikian.
 *
 * Tidak ada "ingat saya 30 hari" seperti pada akun warga. Sesi admin berlaku
 * 12 jam: cukup untuk satu hari kerja, cukup pendek sehingga token yang bocor
 * tidak berguna lama.
 *
 * ── PERBANDINGAN WAKTU-KONSTAN ────────────────────────────────────────────
 * Pemeriksaan kata sandi memakai `timingSafeEqual`, bukan `===`. Tanpa itu,
 * selisih waktu perbandingan string membocorkan berapa karakter awal yang
 * sudah benar.
 */

import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

export const COOKIE_ADMIN = "nf_ops";
export const SESI_JAM = 12;

export type Peran = "pemilik" | "operator" | "pembaca";

export interface Admin {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly role: Peran;
  readonly disabled: boolean;
}

/* ── Kata sandi ──────────────────────────────────────────────────────────── */

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 } as const;

/** Format: `scrypt$N$r$p$salt$hash` (base64). Tidak pernah berisi sandi. */
export function hashPassword(
  sandi: string,
  salt: Buffer = randomBytes(16),
): string {
  const hash = scryptSync(sandi, salt, SCRYPT.keylen, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

/**
 * Periksa kata sandi terhadap hash tersimpan.
 *
 * Parameter N/r/p dibaca dari hash, bukan dari konstanta: bila kelak biaya
 * dinaikkan, hash lama tetap dapat diverifikasi dan pengguna tidak terlempar
 * keluar karena perubahan konfigurasi.
 */
export function verifyPassword(sandi: string, tersimpan: string): boolean {
  const bagian = tersimpan.split("$");
  if (bagian.length !== 6 || bagian[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, hashB64] = bagian;
  try {
    const salt = Buffer.from(saltB64!, "base64");
    const harap = Buffer.from(hashB64!, "base64");
    if (harap.length === 0) return false;
    const nyata = scryptSync(sandi, salt, harap.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });
    return nyata.length === harap.length && timingSafeEqual(harap, nyata);
  } catch {
    // Parameter rusak jangan sampai membuat proses mati; anggap gagal.
    return false;
  }
}

/* ── Token sesi ──────────────────────────────────────────────────────────── */

/** Token mentah hanya ada di cookie. Yang disimpan adalah hash-nya. */
export function buatToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/* ── Validasi ────────────────────────────────────────────────────────────── */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface Masalah {
  readonly field: string;
  readonly message: string;
}

/**
 * Aturan kata sandi admin LEBIH KETAT daripada akun warga.
 *
 * Akun warga boleh 10 karakter karena siapa pun dapat membuatnya dan
 * kehilangan satu akun hanya merugikan pemiliknya. Akun admin dapat melihat
 * data semua orang dan menjalankan tindakan; 12 karakter adalah batas bawah
 * yang wajar untuk itu.
 */
export function periksaKredensial(input: {
  email: string;
  password: string;
  name?: string;
}): readonly Masalah[] {
  const out: Masalah[] = [];
  if (!EMAIL_RE.test(input.email.trim())) {
    out.push({
      field: "email",
      message: "Alamat surel belum benar, contoh: nama@surel.id",
    });
  }
  if (input.password.length < 12) {
    out.push({
      field: "password",
      message: "Kata sandi admin minimal 12 karakter.",
    });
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
      out.push({ field: "name", message: "Nama 2–60 karakter." });
    }
  }
  return out;
}

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

/* ── Peran ───────────────────────────────────────────────────────────────── */

/**
 * Izin per peran.
 *
 * `pembaca` sengaja hanya dapat melihat. Peran itu ada untuk orang yang perlu
 * tahu keadaan sistem (mis. pendamping, penguji) tanpa dapat mengubah apa pun.
 * Menambahkan peran baru tanpa menambahkan barisnya di sini akan gagal
 * dikompilasi — bukan diam-diam memberi izin.
 */
const IZIN = {
  pemilik: ["lihat", "tindakan", "temuan", "admin"],
  operator: ["lihat", "tindakan", "temuan"],
  pembaca: ["lihat"],
} as const satisfies Record<Peran, readonly string[]>;

export type Izin = "lihat" | "tindakan" | "temuan" | "admin";

export function boleh(peran: Peran, izin: Izin): boolean {
  return (IZIN[peran] as readonly string[]).includes(izin);
}

/** Sesi kedaluwarsa: 12 jam dari sekarang. */
export function sesiBerakhir(now = new Date()): Date {
  return new Date(now.getTime() + SESI_JAM * 3_600_000);
}

/**
 * Konfigurasi cookie sesi admin.
 *
 * `httpOnly` — JavaScript di halaman tidak boleh dapat membaca token; itu
 * yang membuat serangan XSS berubah dari "ambil alih sesi" menjadi
 * "tidak berguna".
 * `sameSite=lax` — cukup untuk formulir biasa, tetapi menahan permintaan
 * lintas situs yang menyamar sebagai pengguna.
 * `secure` — hanya HTTPS. Di `localhost` (pengembangan) ini dilonggarkan,
 * karena tanpa itu cookie tidak pernah terkirim dan login tidak mungkin diuji.
 */
export function opsiCookie(now = new Date()) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: sesiBerakhir(now),
  };
}
