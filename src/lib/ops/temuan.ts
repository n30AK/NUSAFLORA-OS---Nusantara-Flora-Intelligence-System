/**
 * NUSAFLORA OS — penyimpanan temuan agen.
 *
 * ── MENGAPA TEMUAN PERLU DISIMPAN SAMA SEKALI ─────────────────────────────
 * Agen dapat dijalankan kapan saja, dan hasilnya selalu dapat dihitung ulang.
 * Jadi mengapa menyimpan? Karena yang penting bukan hasil satu pemeriksaan,
 * melainkan **sejak kapan** sebuah masalah ada. Tanpa penyimpanan, sebuah
 * masalah yang sudah berbulan-bulan tampak sama seperti yang baru muncul
 * semenit lalu — dan operator memperlakukan keduanya dengan cara yang salah.
 *
 * ── IDENTITAS TEMUAN ──────────────────────────────────────────────────────
 * Kunci alaminya `fingerprint` = `agen|kode|subjek`. Menjalankan agen seratus
 * kali untuk masalah yang sama tetap menghasilkan SATU baris dengan
 * `seen_count` bertambah. Itulah sebabnya sidiknya dibentuk dari kode yang
 * stabil, bukan dari judul yang kata-katanya dapat berubah.
 */

import { readStore, updateStore } from "@/lib/store/json-store";
import { modeRepo, type BarisFinding } from "./repo";
import type { Temuan, Tingkat } from "./agents";
import { headerKunci } from "@/lib/ops/kunci-sb";

const URL_SB = (
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://emewanoimhpualuegduw.supabase.co"
).replace(/\/+$/, "");
const KUNCI = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

interface StoreBerkas {
  readonly version: 1;
  readonly temuan: readonly BarisFinding[];
}

const KOSONG: StoreBerkas = { version: 1, temuan: [] };

async function sb<T>(
  jalur: string,
  init: RequestInit & { prefer?: string } = {},
): Promise<T | null> {
  if (!KUNCI) return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(`${URL_SB}/rest/v1/${jalur}`, {
      ...init,
      headers: {
        ...headerKunci(KUNCI),
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(init.prefer ? { Prefer: init.prefer } : {}),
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
 * Simpan hasil pemeriksaan.
 *
 * Temuan yang sudah tidak muncul TIDAK dihapus dan TIDAK ditandai selesai
 * otomatis. Alasannya: agen yang rusak akan berhenti melaporkan apa pun, dan
 * menandai "selesai" secara otomatis akan membuat dashboard tampak bersih
 * justru saat ia paling tidak dapat dipercaya. Temuan hanya ditutup oleh
 * manusia, atau ketika pemeriksaan yang sama muncul lagi dan masalahnya
 * memang hilang — yang dibedakan lewat `seen_count`.
 */
export async function simpanTemuan(
  temuan: readonly Temuan[],
): Promise<{ tersimpan: number; baru: number; berulang: number }> {
  const sekarang = new Date().toISOString();

  if (modeRepo() === "supabase" && KUNCI) {
    const ada = await sb<BarisFinding[]>(
      `ops_findings?select=id,fingerprint,seen_count,state&state=eq.terbuka`,
    );
    const peta = new Map((ada ?? []).map((r) => [r.fingerprint, r]));
    let baru = 0;
    let berulang = 0;

    for (const t of temuan) {
      const lama = peta.get(t.fingerprint);
      if (lama) {
        berulang += 1;
        await sb(`ops_findings?id=eq.${lama.id}`, {
          method: "PATCH",
          prefer: "return=minimal",
          body: JSON.stringify({
            last_seen: sekarang,
            seen_count: lama.seen_count + 1,
            severity: t.severity,
            title: t.title,
            detail: t.detail,
            remedy: t.remedy,
            action: t.action,
            data: t.data,
          }),
        });
      } else {
        baru += 1;
        await sb("ops_findings", {
          method: "POST",
          prefer: "return=minimal",
          body: JSON.stringify({
            fingerprint: t.fingerprint,
            agent: t.agent,
            severity: t.severity,
            title: t.title,
            detail: t.detail,
            remedy: t.remedy,
            action: t.action,
            data: t.data,
          }),
        });
      }
    }
    return { tersimpan: temuan.length, baru, berulang };
  }

  // Jalur berkas (pengembangan luring).
  let baru = 0;
  let berulang = 0;
  await updateStore<StoreBerkas>("ops-findings.json", KOSONG, (s) => {
    const peta = new Map(s.temuan.map((r) => [r.fingerprint, r]));
    for (const t of temuan) {
      const lama = peta.get(t.fingerprint);
      if (lama) {
        berulang += 1;
        peta.set(t.fingerprint, {
          ...lama,
          last_seen: sekarang,
          seen_count: lama.seen_count + 1,
          severity: t.severity,
          title: t.title,
          detail: t.detail,
          remedy: t.remedy,
          action: t.action,
          data: t.data,
        });
      } else {
        baru += 1;
        peta.set(t.fingerprint, {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          fingerprint: t.fingerprint,
          agent: t.agent,
          severity: t.severity,
          title: t.title,
          detail: t.detail,
          remedy: t.remedy,
          action: t.action,
          state: "terbuka",
          first_seen: sekarang,
          last_seen: sekarang,
          seen_count: 1,
          data: t.data,
        });
      }
    }
    return { version: 1, temuan: [...peta.values()] };
  });
  return { tersimpan: temuan.length, baru, berulang };
}

export async function daftarTemuan(
  opsi: { state?: string; batas?: number } = {},
): Promise<readonly BarisFinding[]> {
  const batas = Math.min(Math.max(opsi.batas ?? 100, 1), 500);
  const state =
    opsi.state && ["terbuka", "ditangani", "diabaikan"].includes(opsi.state)
      ? opsi.state
      : "terbuka";

  if (modeRepo() === "supabase" && KUNCI) {
    const rows = await sb<BarisFinding[]>(
      `ops_findings?select=*&state=eq.${state}&order=severity.asc,last_seen.desc&limit=${batas}`,
    );
    return rows ?? [];
  }

  const s = await readStore<StoreBerkas>("ops-findings.json", KOSONG);
  const urutan: Record<Tingkat, number> = { kritis: 0, peringatan: 1, info: 2 };
  return s.temuan
    .filter((t) => t.state === state)
    .sort(
      (a, b) =>
        urutan[a.severity] - urutan[b.severity] ||
        (a.last_seen < b.last_seen ? 1 : -1),
    )
    .slice(0, batas);
}

/** Tutup temuan: `ditangani` bila diperbaiki, `diabaikan` bila sengaja dibiarkan. */
export async function tutupTemuan(
  id: string,
  aksi: "ditangani" | "diabaikan",
  oleh: string,
): Promise<boolean> {
  const isi = {
    state: aksi,
    resolved_at: new Date().toISOString(),
    resolved_by: oleh,
  };
  if (modeRepo() === "supabase" && KUNCI) {
    const res = await sb<unknown>(`ops_findings?id=eq.${id}`, {
      method: "PATCH",
      prefer: "return=representation",
      body: JSON.stringify(isi),
    });
    return Array.isArray(res) && res.length > 0;
  }
  let ketemu = false;
  await updateStore<StoreBerkas>("ops-findings.json", KOSONG, (s) => ({
    version: 1,
    temuan: s.temuan.map((t) => {
      if (t.id !== id) return t;
      ketemu = true;
      return { ...t, ...isi };
    }),
  }));
  return ketemu;
}
