/**
 * NUSAFLORA OS — Supabase REST access (no SDK dependency).
 *
 * Design constraints:
 *  1. The app must render offline. Supabase is a *sync target*, not a
 *     prerequisite. Every read here returns `null` on failure and the caller
 *     falls back to the local codex mirror.
 *  2. Only the publishable/anon key is ever used — RLS enforces read-only.
 *  3. No `@supabase/supabase-js` in the bundle: three `fetch` calls are enough
 *     and keep the build small and auditable.
 */

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "") ??
  "https://emewanoimhpualuegduw.supabase.co";

export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "sb_publishable_sf2yewihT9pTPbAMdPYBZQ_EALPTvk_";

import { headerKunci } from "@/lib/ops/kunci-sb";

export const CODEX_LIVE = process.env.NEXT_PUBLIC_CODEX_LIVE !== "0";

/**
 * ── CACHE BACA KORPUS, DAN MENGAPA IA HARUS DAPAT DIBERSIHKAN ────────────
 * Next menyimpan hasil `fetch` selama `revalidate` detik. Itu baik untuk
 * pembaca, tetapi berarti suntingan korpus di basis data baru terlihat
 * beberapa menit kemudian — dan tidak ada cara mempercepatnya dari luar.
 *
 * `segarkan-mirror` di dashboard dulu hanya MENCATAT bahwa ia berjalan.
 * Sekarang ia benar-benar membuang cache: penghitung di bawah masuk ke URL
 * sebagai parameter, sehingga setiap kali dibersihkan alamat yang diminta
 * berubah dan Next mengambil data baru.
 *
 * Penghitung disimpan di `globalThis` karena ia harus bertahan lintas modul
 * dalam satu proses. Di Cloudflare Workers setiap isolate punya salinannya
 * sendiri: membersihkan dari satu isolate tidak membersihkan yang lain, dan
 * itu disebutkan di dashboard alih-alih disembunyikan.
 */
const g = globalThis as unknown as {
  __nfMirrorEpoch?: number;
  __nfMirrorPada?: number;
};

export function epokMirror(): number {
  return g.__nfMirrorEpoch ?? 0;
}

/** Kapan cache terakhir dibersihkan. `null` = belum pernah. */
export function kapanMirrorDibersihkan(): number | null {
  return g.__nfMirrorPada ?? null;
}

/**
 * Membuang cache baca korpus.
 *
 * Mengembalikan epok yang baru. Pemanggil (tindakan `segarkan-mirror`)
 * mencatatnya ke peristiwa, sehingga jejaknya dapat dibaca ulang — sebuah
 * tindakan yang mengaku berjalan tanpa bukti tidak berbeda dari yang tidak
 * berjalan sama sekali.
 */
export function bersihkanMirror(): number {
  g.__nfMirrorEpoch = epokMirror() + 1;
  g.__nfMirrorPada = Date.now();
  return g.__nfMirrorEpoch;
}

interface RequestOptions {
  readonly limit?: number;
  readonly select?: string;
  readonly order?: string;
  readonly filters?: Readonly<Record<string, string>>;
  readonly revalidate?: number;
}

export interface SupabaseResult<T> {
  readonly ok: boolean;
  readonly data: T | null;
  readonly error: string | null;
  readonly source: "live" | "mirror";
}

function buildUrl(table: string, opts: RequestOptions): string {
  const params = new URLSearchParams();
  params.set("select", opts.select ?? "*");
  if (opts.limit) params.set("limit", String(opts.limit));
  if (opts.order) params.set("order", opts.order);
  for (const [k, v] of Object.entries(opts.filters ?? {})) params.set(k, v);
  // Parameter epok membuat setiap pembersihan menghasilkan URL yang berbeda,
  // sehingga cache Next tidak dapat menyajikan jawaban lama.
  const epok = epokMirror();
  if (epok > 0) params.set("nf_epok", String(epok));
  return `${SUPABASE_URL}/rest/v1/${table}?${params.toString()}`;
}

/** Read rows. Returns `ok:false` (never throws) so callers can fall back. */
export async function sbSelect<T>(
  table: string,
  opts: RequestOptions = {},
): Promise<SupabaseResult<T[]>> {
  if (!CODEX_LIVE) {
    return { ok: false, data: null, error: "CODEX_LIVE=0", source: "mirror" };
  }
  try {
    const res = await fetch(buildUrl(table, opts), {
      headers: {
        ...headerKunci(SUPABASE_KEY),
        Accept: "application/json",
      },
      next: { revalidate: opts.revalidate ?? 300 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      return {
        ok: false,
        data: null,
        error: `HTTP ${res.status}`,
        source: "mirror",
      };
    }
    const data = (await res.json()) as T[];
    return { ok: true, data, error: null, source: "live" };
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: err instanceof Error ? err.message : "unknown",
      source: "mirror",
    };
  }
}

export interface CodexStats {
  readonly flora: number;
  readonly flora_verified: number;
  readonly flora_toxic: number;
  readonly flora_protected: number;
  readonly flora_endemic: number;
  readonly manuscripts: number;
  readonly manuscripts_digitized: number;
  readonly citations: number;
  readonly recipes: number;
  readonly recipes_verified: number;
  readonly practices: number;
  readonly pusaka_public: number;
  readonly pusaka_protected: number;
  readonly kingdoms: number;
  readonly evidence_tiers: Record<string, number>;
}

/** Server-side RPC to `codex_stats()`; returns null when offline. */
export async function sbStats(): Promise<SupabaseResult<CodexStats>> {
  if (!CODEX_LIVE)
    return { ok: false, data: null, error: "CODEX_LIVE=0", source: "mirror" };
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/codex_stats`, {
      method: "POST",
      headers: {
        ...headerKunci(SUPABASE_KEY),
        "Content-Type": "application/json",
      },
      body: "{}",
      next: { revalidate: 120 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok)
      return {
        ok: false,
        data: null,
        error: `HTTP ${res.status}`,
        source: "mirror",
      };
    const data = (await res.json()) as CodexStats;
    return { ok: true, data, error: null, source: "live" };
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: err instanceof Error ? err.message : "unknown",
      source: "mirror",
    };
  }
}
