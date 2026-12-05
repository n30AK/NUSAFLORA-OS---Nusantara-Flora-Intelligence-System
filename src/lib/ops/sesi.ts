/**
 * NUSAFLORA OS — sesi admin: satu tempat yang tahu siapa sedang masuk.
 *
 * Setiap rute dashboard memanggil `adminSekarang()`. Bila ia mengembalikan
 * `null`, rute harus menolak — bukan memakai nilai bawaan. Kesalahan yang
 * paling sering pada dashboard admin adalah "lupa memeriksa sesi di satu
 * rute baru", dan karena itu pemeriksaannya sengaja dibuat satu fungsi yang
 * harus dipanggil, bukan middleware yang bisa terlewat.
 */

import { cookies } from "next/headers";
import {
  COOKIE_ADMIN,
  buatToken,
  hashToken,
  boleh,
  type Admin,
  type Izin,
} from "./auth";
import {
  cariAdmin,
  cariSesi,
  catatLoginAdmin,
  daftarPeristiwa,
  simpanSesi,
  cabutSesi,
  catatPeristiwa,
  modeRepo,
  type BarisAdmin,
  type SumberRepo,
} from "./repo";
import { tandaiAktif } from "./pengelola";

export interface SesiAdmin {
  readonly admin: Admin;
  readonly sumber: SumberRepo | "berkas";
}

function keAdmin(b: BarisAdmin): Admin {
  return {
    id: b.id,
    email: b.email,
    name: b.name,
    role: b.role,
    disabled: b.disabled,
  };
}

/** Sesi yang sedang aktif, atau `null`. Tidak pernah melempar. */
export async function adminSekarang(): Promise<SesiAdmin | null> {
  try {
    const jar = await cookies();
    const token = jar.get(COOKIE_ADMIN)?.value;
    if (!token) return null;

    const sesi = await cariSesi(hashToken(token));
    if (!sesi || !sesi.berlaku) return null;

    const baris = await cariAdminById(sesi.adminId);
    if (!baris || baris.disabled) return null;

    /*
     * Menandai "terakhir terlihat" TIDAK ditunggu: ini catatan kenyamanan
     * untuk halaman Pengelola, bukan bagian dari keputusan izin. Menunggunya
     * akan menambah satu perjalanan basis data pada SETIAP permintaan
     * dashboard, dan kegagalannya tidak boleh membuat halaman gagal.
     */
    void tandaiAktif(baris.id);

    return { admin: keAdmin(baris), sumber: modeRepo() ?? "berkas" };
  } catch {
    return null;
  }
}

async function cariAdminById(id: string): Promise<BarisAdmin | null> {
  // `cariAdmin` mencari lewat email; untuk id dibutuhkan jalur sendiri.
  if (modeRepo() === "supabase") {
    const res = await fetch(
      `${process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://emewanoimhpualuegduw.supabase.co"}/rest/v1/ops_admins?id=eq.${id}&select=*&limit=1`,
      {
        headers: {
          apikey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`,
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as BarisAdmin[];
    return rows[0] ?? null;
  }
  const { readStore } = await import("@/lib/store/json-store");
  const s = await readStore<{ version: 1; admins: readonly BarisAdmin[] }>(
    "ops-admins.json",
    {
      version: 1,
      admins: [],
    },
  );
  return s.admins.find((a) => a.id === id) ?? null;
}

export interface HasilMasuk {
  readonly ok: boolean;
  readonly reason?: string;
  readonly admin?: Admin;
}

/**
 * Masuk.
 *
 * Pesan galatnya sengaja sama untuk "surel tidak dikenal" dan "sandi salah".
 * Membedakannya akan memberi tahu penyerang alamat mana yang punya akun.
 */
export async function masuk(email: string, sandi: string): Promise<HasilMasuk> {
  const baris = await cariAdmin(email.trim().toLowerCase());
  if (!baris || baris.disabled) {
    await catatPeristiwa({
      kind: "login-gagal",
      severity: "peringatan",
      actor: "anonim",
      subject: email.slice(0, 64),
      message:
        "Percobaan masuk dashboard dengan akun yang tidak dikenal atau dinonaktifkan.",
    });
    return { ok: false, reason: "Surel atau kata sandi salah." };
  }

  const { verifyPassword } = await import("./auth");
  if (!verifyPassword(sandi, baris.password_hash)) {
    await catatPeristiwa({
      kind: "login-gagal",
      severity: "peringatan",
      actor: baris.email,
      message: "Kata sandi salah untuk akun admin.",
    });
    return { ok: false, reason: "Surel atau kata sandi salah." };
  }

  const token = buatToken();
  const { sesiBerakhir } = await import("./auth");
  await simpanSesi(hashToken(token), baris.id, sesiBerakhir().toISOString());
  await catatLoginAdmin(baris.id);
  await catatPeristiwa({
    kind: "login",
    severity: "info",
    actor: baris.email,
    message: "Masuk dashboard.",
  });

  const jar = await cookies();
  const { opsiCookie } = await import("./auth");
  jar.set(COOKIE_ADMIN, token, opsiCookie());
  return { ok: true, admin: keAdmin(baris) };
}

export async function keluar(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE_ADMIN)?.value;
  if (token) {
    await cabutSesi(hashToken(token));
  }
  jar.delete(COOKIE_ADMIN);
}

/** Penjaga: sesi wajib, dan izin wajib. */
export async function butuh(izin: Izin): Promise<SesiAdmin | null> {
  const s = await adminSekarang();
  if (!s) return null;
  return boleh(s.admin.role, izin) ? s : null;
}

export { daftarPeristiwa };
