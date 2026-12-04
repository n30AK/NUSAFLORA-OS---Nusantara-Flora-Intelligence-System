/**
 * NUSAFLORA OS — master data pengelola.
 *
 * ── MENGAPA TERPISAH DARI `sesi.ts` ───────────────────────────────────────
 * `sesi.ts` menjawab "siapa yang sedang memakai dashboard ini". Modul ini
 * menjawab pertanyaan lain: "siapa saja yang boleh masuk, dan sejak kapan
 * mereka tidak pernah datang". Yang pertama dipanggil setiap permintaan,
 * yang kedua hanya saat seseorang membuka halaman pengelola.
 *
 * Memisahkannya menjaga jalur panas tetap ringan, dan — lebih penting —
 * menjaga agar daftar akun tidak pernah ikut terbaca pada permintaan yang
 * tidak membutuhkannya.
 *
 * ── KATA SANDI TIDAK ADA DI SINI ─────────────────────────────────────────
 * Modul ini tidak pernah menyentuh `password_hash` kecuali untuk menyebut
 * ada atau tidaknya. Mengubah kata sandi tetap lewat `scripts/ops-admin.mjs`,
 * di luar jangkauan API dashboard: pemulihan akun tidak boleh bergantung pada
 * akun lain yang mungkin sudah diambil alih.
 */
import {
  bacaAdminBerkas,
  modeRepo,
  sb,
  sbTulis,
  ubahAdminBerkas,
  type BarisAdmin,
} from "./repo";

/** Baris master data yang aman ditampilkan di dashboard. */
export interface Pengelola {
  readonly id: string;
  readonly email: string;
  readonly nama: string;
  readonly peran: "pemilik" | "operator" | "pembaca";
  readonly jabatan: string | null;
  readonly catatan: string | null;
  readonly aktif: boolean;
  readonly dibuat: string | null;
  readonly masukTerakhir: string | null;
  readonly terakhirAktif: string | null;
  /** Jumlah sesi yang masih berlaku — akun yang menganggur punya nol. */
  readonly sesiAktif: number;
}

interface BarisAdminPenuh extends BarisAdmin {
  readonly created_at?: string | null;
  readonly jabatan?: string | null;
  readonly catatan?: string | null;
  readonly terakhir_aktif?: string | null;
}

/* ── Baca ────────────────────────────────────────────────────────────────── */

/** Seluruh pengelola, urut dari yang terakhir aktif. */
export async function daftarPengelola(): Promise<readonly Pengelola[]> {
  if (modeRepo() === "supabase") {
    const rows = await sb<BarisAdminPenuh[]>(
      "ops_admins?select=id,email,name,role,disabled,created_at,last_login_at,jabatan,catatan,terakhir_aktif&order=created_at.asc",
    );
    if (!rows) return [];
    const sesi = await sb<{ admin_id: string }[]>(
      "ops_sessions?revoked_at=is.null&expires_at=gt.now()&select=admin_id",
    );
    const hitung = new Map<string, number>();
    for (const s of sesi ?? [])
      hitung.set(s.admin_id, (hitung.get(s.admin_id) ?? 0) + 1);
    return rows.map((r) => kePengelola(r, hitung.get(r.id) ?? 0));
  }

  /* Berkas: dibaca lewat jalur yang sama dengan autentikasi supaya tidak ada
     dua sumber kebenaran untuk akun yang sama. */
  const isi = await bacaAdminBerkas();
  return isi.map((a) =>
    kePengelola(
      {
        id: a.id,
        email: a.email,
        name: a.name,
        password_hash: "",
        role: a.role,
        disabled: a.disabled,
        last_login_at: a.last_login_at ?? null,
        created_at: a.created_at ?? null,
        jabatan: a.jabatan ?? null,
        catatan: a.catatan ?? null,
        terakhir_aktif: a.terakhir_aktif ?? null,
      },
      0,
    ),
  );
}

function kePengelola(r: BarisAdminPenuh, sesiAktif: number): Pengelola {
  return {
    id: r.id,
    email: r.email,
    nama: r.name,
    peran: r.role,
    jabatan: r.jabatan ?? null,
    catatan: r.catatan ?? null,
    aktif: !r.disabled,
    dibuat: r.created_at ?? null,
    masukTerakhir: r.last_login_at ?? null,
    terakhirAktif: r.terakhir_aktif ?? null,
    sesiAktif,
  };
}

/* ── Tulis ───────────────────────────────────────────────────────────────── */

export interface UbahPengelola {
  readonly nama?: string;
  readonly jabatan?: string;
  readonly catatan?: string;
  readonly disabled?: boolean;
}

/**
 * Memperbarui profil kerja seorang pengelola.
 *
 * Mengembalikan `{ ok: false }` bila pengelola tidak ditemukan — bukan
 * melempar. Pemanggil (rute API) menerjemahkannya menjadi jawaban yang jujur
 * alih-alih galat 500.
 */
export async function perbaruiPengelola(
  id: string,
  ubah: UbahPengelola,
): Promise<{ ok: boolean }> {
  const isi: Record<string, unknown> = {};
  if (ubah.nama !== undefined) {
    const n = ubah.nama.trim();
    if (!n) return { ok: false };
    isi.name = n;
  }
  if (ubah.jabatan !== undefined) isi.jabatan = ubah.jabatan.trim() || null;
  if (ubah.catatan !== undefined) isi.catatan = ubah.catatan.trim() || null;
  if (ubah.disabled !== undefined) isi.disabled = ubah.disabled;
  if (Object.keys(isi).length === 0) return { ok: true };

  if (modeRepo() === "supabase") {
    const ok = await sbTulis(`ops_admins?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      prefer: "return=minimal",
      body: JSON.stringify(isi),
    });
    return { ok };
  }

  return ubahAdminBerkas(id, (a) => ({
    ...a,
    ...(isi.name !== undefined ? { name: isi.name as string } : {}),
    ...(isi.jabatan !== undefined
      ? { jabatan: isi.jabatan as string | null }
      : {}),
    ...(isi.catatan !== undefined
      ? { catatan: isi.catatan as string | null }
      : {}),
    ...(isi.disabled !== undefined
      ? { disabled: isi.disabled as boolean }
      : {}),
  }));
}

/**
 * Menandai kapan seorang pengelola terakhir terlihat.
 *
 * Dipanggil saat sesinya dipakai. Tidak menunggu hasilnya: ini catatan
 * kenyamanan, dan kegagalannya tidak boleh membuat permintaan gagal.
 */
export async function tandaiAktif(id: string): Promise<void> {
  const sekarang = new Date().toISOString();
  if (modeRepo() === "supabase") {
    await sbTulis(`ops_admins?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      prefer: "return=minimal",
      body: JSON.stringify({ terakhir_aktif: sekarang }),
    }).catch(() => false);
    return;
  }
  await ubahAdminBerkas(id, (a) => ({ ...a, terakhir_aktif: sekarang })).catch(
    () => ({ ok: false }),
  );
}
