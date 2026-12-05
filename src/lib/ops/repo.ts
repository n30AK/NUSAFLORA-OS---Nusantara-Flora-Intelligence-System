/**
 * NUSAFLORA OS — penyimpanan dashboard: hibrida, dan jujur soal itu.
 *
 * ── KENAPA DUA JALUR ──────────────────────────────────────────────────────
 * Di produksi (Cloudflare Workers) tidak ada disk yang bertahan. Dashboard
 * yang menyimpan temuan agent di berkas akan kehilangan seluruh riwayatnya
 * pada setiap penerapan — dan lebih buruk, akan tampak berjalan baik
 * sampai seseorang menyadari riwayatnya kosong.
 *
 * Karena itu Supabase adalah jalur utama. Berkas JSON tetap ada untuk
 * pengembangan luring dan pengujian, dan `sumber` selalu dilaporkan supaya
 * UI dapat menyebut kebenarannya alih-alih menampilkan angka campuran
 * tanpa keterangan.
 *
 * ── KUNCI APA YANG DIPAKAI DI MANA ────────────────────────────────────────
 *   · Aplikasi (bundel Worker)  : publishable key. Hanya dapat memanggil
 *     fungsi sempit; tidak dapat membaca satu pun tabel ops.
 *   · Script server / uji       : service role key (`SUPABASE_SERVICE_ROLE_KEY`).
 *     Dipakai untuk membaca dan menulis tabel ops. TIDAK PERNAH ikut ke
 *     bundel browser — kunci ini dinamai tanpa `NEXT_PUBLIC_` justru supaya
 *     Next tidak pernah menyisipkannya ke klien.
 */

import { readStore, updateStore } from "@/lib/store/json-store";
import type { Temuan, Tingkat } from "./agents";
import { headerKunci } from "@/lib/ops/kunci-sb";

export type SumberRepo = "supabase" | "berkas";

const URL_SB = (
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://emewanoimhpualuegduw.supabase.co"
).replace(/\/+$/, "");

/** Hanya tersedia di server. Tidak pernah `NEXT_PUBLIC_`. */
const KUNCI_SB = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export function modeRepo(): SumberRepo | null {
  if (!KUNCI_SB) return null;
  return "supabase";
}

/**
 * Satu kalimat menjelaskan bahwa dashboard sedang TIDAK menyentuh Supabase.
 *
 * Mengapa perlu: tanpa kunci, login jatuh ke berkas lokal. Bila skrip pembuat
 * akun menulis ke Supabase tetapi server membaca berkas, akunnya "ada" dan
 * login tetap gagal — tanpa satu pun petunjuk sebabnya. Lebih buruk lagi,
 * akun uji lokal bisa lolos masuk ke dashboard yang mengaku produksi.
 *
 * Mengembalikan `null` saat mode Supabase, supaya pemanggil tidak perlu
 * memeriksa dua hal.
 */
export function peringatanMode(mode: SumberRepo | null): string | null {
  if (mode === "supabase") return null;
  return (
    "Dashboard berjalan dalam mode berkas: SUPABASE_SERVICE_ROLE_KEY tidak terbaca, " +
    "jadi akun dan data disimpan di berkas lokal — bukan di basis data produksi. " +
    "Akun yang dibuat lewat skrip produksi TIDAK akan bisa masuk di sini."
  );
}

export async function sb<T>(
  jalur: string,
  init: RequestInit & { prefer?: string } = {},
): Promise<T | null> {
  if (!KUNCI_SB) return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(`${URL_SB}/rest/v1/${jalur}`, {
      ...init,
      headers: {
        ...headerKunci(KUNCI_SB),
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(init.prefer ? { Prefer: init.prefer } : {}),
        ...(init.headers ?? {}),
      },
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    if (res.status === 204) return [] as unknown as T;
    const teks = await res.text();
    return teks ? (JSON.parse(teks) as T) : ([] as unknown as T);
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/**
 * Panggilan tulis ke PostgREST.
 *
 * Dipisahkan dari `sb` (baca) karena tulis perlu menyebut `Prefer` dan karena
 * hasilnya cukup "berhasil atau tidak" — bukan data. Mengembalikan `true`
 * hanya bila server menjawab 2xx; kegagalan tidak dilempar supaya pemanggil
 * dapat memutuskan sendiri (menu jatuh ke kode, durasi diabaikan).
 */
export async function sbTulis(
  jalur: string,
  init: RequestInit & { prefer?: string } = {},
): Promise<boolean> {
  if (!KUNCI_SB) return false;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(`${URL_SB}/rest/v1/${jalur}`, {
      ...init,
      headers: {
        ...headerKunci(KUNCI_SB),
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(init.prefer ? { Prefer: init.prefer } : {}),
        ...(init.headers ?? {}),
      },
      signal: ctrl.signal,
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

/* ── Bentuk baris di basis data ──────────────────────────────────────────── */

export interface BarisAdmin {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly password_hash: string;
  readonly role: "pemilik" | "operator" | "pembaca";
  readonly disabled: boolean;
  readonly last_login_at: string | null;
  /**
   * Sandi saat ini bersifat SEMENTARA dan harus diganti pemiliknya.
   *
   * Kolom ini ada sejak migrasi 006, tetapi bertahun-tahun tidak dibaca kode
   * mana pun — komentar skemanya menjanjikan "dipaksa naik saat masuk
   * berhasil" tanpa ada yang menepatinya. Sekarang dibaca `ganti-sandi.ts`.
   * Opsional karena jalur berkas (pengembangan luring) tidak memilikinya.
   */
  readonly rehash_needed?: boolean;
  /* Master data (migrasi 007). Boleh kosong: akun lama tidak perlu diisi. */
  readonly created_at?: string | null;
  readonly jabatan?: string | null;
  readonly catatan?: string | null;
  readonly terakhir_aktif?: string | null;
}

export interface BarisSesi {
  readonly admin_id: string;
  readonly expires_at: string;
  readonly revoked_at: string | null;
}

export interface TemuanTersimpan extends Temuan {
  readonly id?: string;
  readonly state?: "terbuka" | "ditangani" | "diabaikan";
  readonly firstSeen?: string;
  readonly lastSeen?: string;
  readonly seenCount?: number;
}

export interface BarisFinding {
  readonly id: string;
  readonly fingerprint: string;
  readonly agent: string;
  readonly severity: Tingkat;
  readonly title: string;
  readonly detail: string;
  readonly remedy: string | null;
  readonly action: string | null;
  readonly state: "terbuka" | "ditangani" | "diabaikan";
  readonly first_seen: string;
  readonly last_seen: string;
  readonly seen_count: number;
  readonly data: Record<string, unknown>;
}

export interface BarisAction {
  readonly id: string;
  readonly at: string;
  readonly kind: string;
  readonly mode: "otomatis" | "manual";
  readonly actor: string;
  readonly ok: boolean | null;
  readonly summary: string;
  readonly output: string | null;
  readonly finding_id: string | null;
}

export interface BarisEvent {
  readonly id: number;
  readonly at: string;
  readonly kind: string;
  readonly severity: Tingkat;
  readonly actor: string;
  readonly subject: string | null;
  readonly message: string;
  readonly data: Record<string, unknown>;
}

/* ── Admin ───────────────────────────────────────────────────────────────── */

export async function cariAdmin(email: string): Promise<BarisAdmin | null> {
  if (modeRepo() === "supabase") {
    const rows = await sb<BarisAdmin[]>(
      `ops_admins?email=eq.${encodeURIComponent(email)}&select=*&limit=1`,
    );
    return rows?.[0] ?? null;
  }
  const berkas = await bacaAdminBerkas();
  return (
    berkas.find((a) => a.email.toLowerCase() === email.toLowerCase()) ?? null
  );
}

export async function catatLoginAdmin(id: string): Promise<void> {
  if (modeRepo() === "supabase") {
    await sb(`ops_admins?id=eq.${id}`, {
      method: "PATCH",
      prefer: "return=minimal",
      body: JSON.stringify({ last_login_at: new Date().toISOString() }),
    });
    return;
  }
  await updateStore<{ version: 1; admins: readonly BarisAdmin[] }>(
    "ops-admins.json",
    { version: 1, admins: [] },
    (s) => ({
      version: 1,
      admins: s.admins.map((a) =>
        a.id === id ? { ...a, last_login_at: new Date().toISOString() } : a,
      ),
    }),
  );
}

export async function bacaAdminBerkas(): Promise<readonly BarisAdmin[]> {
  try {
    const s = await readStore<{ version: 1; admins: readonly BarisAdmin[] }>(
      "ops-admins.json",
      { version: 1, admins: [] },
    );
    return s.admins;
  } catch {
    return [];
  }
}

/** Menulis satu perubahan ke berkas admin. Dipakai master data (lokal). */
export async function ubahAdminBerkas(
  id: string,
  f: (a: BarisAdmin) => BarisAdmin,
): Promise<{ ok: boolean }> {
  let ketemu = false;
  await updateStore<{ version: 1; admins: readonly BarisAdmin[] }>(
    "ops-admins.json",
    { version: 1, admins: [] },
    (s) => {
      const admins = s.admins.map((a) => {
        if (a.id !== id) return a;
        ketemu = true;
        return f(a);
      });
      return { version: 1, admins };
    },
  );
  return { ok: ketemu };
}

/* ── Sesi ────────────────────────────────────────────────────────────────── */

export async function simpanSesi(
  tokenHash: string,
  adminId: string,
  expiresAt: string,
): Promise<void> {
  if (modeRepo() === "supabase") {
    await sb("ops_sessions", {
      method: "POST",
      prefer: "return=minimal",
      body: JSON.stringify({
        token_hash: tokenHash,
        admin_id: adminId,
        expires_at: expiresAt,
      }),
    });
    return;
  }
  await updateStore<{
    version: 1;
    sesi: readonly {
      token_hash: string;
      admin_id: string;
      expires_at: string;
      revoked_at: string | null;
    }[];
  }>("ops-sessions.json", { version: 1, sesi: [] }, (s) => ({
    version: 1,
    sesi: [
      ...s.sesi,
      {
        token_hash: tokenHash,
        admin_id: adminId,
        expires_at: expiresAt,
        revoked_at: null,
      },
    ],
  }));
}

export async function cariSesi(
  tokenHash: string,
): Promise<{ adminId: string; berlaku: boolean } | null> {
  if (modeRepo() === "supabase") {
    const rows = await sb<BarisSesi[]>(
      `ops_sessions?token_hash=eq.${encodeURIComponent(tokenHash)}&select=admin_id,expires_at,revoked_at&limit=1`,
    );
    const r = rows?.[0];
    if (!r) return null;
    return {
      adminId: r.admin_id,
      berlaku: !r.revoked_at && new Date(r.expires_at) > new Date(),
    };
  }
  const s = await readStore<{
    version: 1;
    sesi: readonly {
      token_hash: string;
      admin_id: string;
      expires_at: string;
      revoked_at: string | null;
    }[];
  }>("ops-sessions.json", { version: 1, sesi: [] });
  const r = s.sesi.find((x) => x.token_hash === tokenHash);
  if (!r) return null;
  return {
    adminId: r.admin_id,
    berlaku: !r.revoked_at && new Date(r.expires_at) > new Date(),
  };
}

export async function cabutSesi(tokenHash: string): Promise<void> {
  if (modeRepo() === "supabase") {
    await sb(`ops_sessions?token_hash=eq.${encodeURIComponent(tokenHash)}`, {
      method: "PATCH",
      prefer: "return=minimal",
      body: JSON.stringify({ revoked_at: new Date().toISOString() }),
    });
    return;
  }
  await updateStore<{
    version: 1;
    sesi: readonly {
      token_hash: string;
      admin_id: string;
      expires_at: string;
      revoked_at: string | null;
    }[];
  }>("ops-sessions.json", { version: 1, sesi: [] }, (s) => ({
    version: 1,
    sesi: s.sesi.map((x) =>
      x.token_hash === tokenHash
        ? { ...x, revoked_at: new Date().toISOString() }
        : x,
    ),
  }));
}

/* ── Peristiwa ───────────────────────────────────────────────────────────── */

export async function catatPeristiwa(input: {
  kind: string;
  severity?: Tingkat;
  actor?: string;
  subject?: string | null;
  message: string;
  data?: Record<string, unknown>;
}): Promise<void> {
  const baris = {
    kind: input.kind,
    severity: input.severity ?? "info",
    actor: input.actor ?? "sistem",
    subject: input.subject ?? null,
    message: input.message,
    data: input.data ?? {},
  };
  if (modeRepo() === "supabase") {
    await sb("ops_events", {
      method: "POST",
      prefer: "return=minimal",
      body: JSON.stringify(baris),
    });
    return;
  }
  try {
    await updateStore<{
      version: 1;
      events: readonly (typeof baris & { at: string })[];
    }>("ops-events.json", { version: 1, events: [] }, (s) => ({
      version: 1,
      events: [...s.events, { ...baris, at: new Date().toISOString() }].slice(
        -500,
      ),
    }));
  } catch {
    /* Peristiwa tidak boleh menjatuhkan permintaan. */
  }
}

export async function daftarPeristiwa(
  batas = 100,
): Promise<readonly BarisEvent[]> {
  if (modeRepo() === "supabase") {
    const rows = await sb<BarisEvent[]>(
      `ops_events?select=*&order=at.desc&limit=${Math.min(Math.max(batas, 1), 500)}`,
    );
    return rows ?? [];
  }
  const s = await readStore<{ version: 1; events: readonly BarisEvent[] }>(
    "ops-events.json",
    { version: 1, events: [] },
  );
  return [...s.events].reverse().slice(0, batas);
}
