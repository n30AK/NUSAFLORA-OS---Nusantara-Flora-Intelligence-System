/**
 * NUSAFLORA OS — telemetri operasional, dua tujuan tulis.
 *
 * ── MASALAH YANG DIPECAHKAN BERKAS INI ─────────────────────────────────────
 * Pertanyaan "berapa orang memakai aplikasi ini" dulu dijawab dari
 * `.data/usage.json` lewat `node:fs`. Di Cloudflare Workers tidak ada disk
 * yang bertahan: berkas itu hilang pada setiap deploy, dan dua replika tidak
 * berbagi apa pun. Artinya angka yang ditampilkan di halaman statistik bukan
 * angka yang lebih kecil dari kenyataan — ia angka yang **dimulai ulang**
 * setiap kali kode baru terbit.
 *
 * Sekarang setiap pembukaan aplikasi dan setiap panggilan pengenal tanaman
 * dicatat ke Supabase lewat fungsi `nf_record_visit` / `nf_record_ai_run`.
 * Fungsi itu SECURITY DEFINER dan sempit: mereka hanya dapat MENULIS
 * hitungan, tidak dapat membaca apa pun. Kunci publishable yang tertanam di
 * bundel browser tidak dapat dipakai untuk mengintip data orang lain.
 *
 * ── MENGAPA TETAP ADA JALUR BERKAS ─────────────────────────────────────────
 * Pengembangan luring tidak boleh memerlukan jaringan. Tanpa Supabase
 * (atau dengan `NUSAFLORA_TELEMETRY=berkas`), catatan ditulis ke berkas
 * JSON seperti sebelumnya. Setiap pembaca mendapat `sumber` yang menyatakan
 * dari mana angkanya datang, dan UI wajib menampilkannya — angka dari berkas
 * lokal tidak boleh tampil seolah-olah angka seluruh pengguna.
 */

import { createHash } from "node:crypto";
import { readStore, updateStore } from "@/lib/store/json-store";
import { headerKunci } from "@/lib/ops/kunci-sb";

/** Dari mana sebuah angka berasal. Ditampilkan di UI, bukan disembunyikan. */
export type SumberTelemetri = "supabase" | "berkas";

export interface RingkasanPemakaian {
  readonly sumber: SumberTelemetri;
  readonly hariIni: {
    readonly tanggal: string;
    readonly kunjungan: number;
    readonly pengunjung: number;
    readonly ai: number;
  };
  readonly kemarin: { readonly kunjungan: number; readonly pengunjung: number };
  readonly tujuhHari: {
    readonly kunjungan: number;
    readonly pengunjung: number;
  };
  readonly tigaPuluhHari: {
    readonly kunjungan: number;
    readonly pengunjung: number;
  };
  readonly total: { readonly kunjungan: number; readonly pengunjung: number };
  readonly deret: readonly {
    readonly tanggal: string;
    readonly kunjungan: number;
    readonly pengunjung: number;
    readonly ai: number;
    readonly aiGagal: number;
  }[];
  readonly ai: {
    readonly hariIni: number;
    readonly gagal24: number;
    readonly sukses24: number;
    readonly latensiP50: number | null;
    readonly latensiP95: number | null;
    readonly kuotaTerakhir: number | null;
  };
}

const SUPABASE_URL = (
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  process.env.SUPABASE_URL ??
  "https://emewanoimhpualuegduw.supabase.co"
).replace(/\/+$/, "");

const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.SUPABASE_ANON_KEY ??
  "sb_publishable_sf2yewihT9pTPbAMdPYBZQ_EALPTvk_";

/**
 * Mode telemetri.
 *
 *   "auto"      — Supabase bila dapat dijangkau, berkas bila tidak (bawaan)
 *   "supabase"  — paksa Supabase; kegagalan dilaporkan, tidak disembunyikan
 *   "berkas"    — paksa berkas lokal (pengembangan luring)
 */
export type ModeTelemetri = "auto" | "supabase" | "berkas";

export function modeTelemetri(): ModeTelemetri {
  const v = (
    process.env.NUSAFLORA_TELEMETRY ??
    process.env.NEXT_PUBLIC_TELEMETRY ??
    "auto"
  ).toLowerCase();
  return v === "supabase" || v === "berkas" ? v : "auto";
}

/**
 * Sidik pengunjung harian.
 *
 * Sama seperti versi berkas sebelumnya: hash sekali pakai per hari, sehingga
 * orang yang sama besok terhitung sebagai pengunjung berbeda dan tidak dapat
 * dilacak lintas hari. Tanpa `NF_COUNTER_PEPPER`, hash tetap dibuat tetapi
 * memakai garam tetap yang dapat ditebak — dan itu dikatakan di dokumentasi,
 * bukan disembunyikan.
 */
export function sidikPengunjung(
  hari: string,
  ip: string,
  ua: string,
  pepper = process.env.NF_COUNTER_PEPPER ?? "",
): string {
  return createHash("sha256")
    .update(`${pepper}:${hari}:${ip}:${ua}`)
    .digest("hex")
    .slice(0, 32);
}

function hariUTC(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

async function rpc(
  nama: string,
  argumen: Record<string, unknown>,
  timeoutMs = 3500,
): Promise<unknown | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${nama}`, {
      method: "POST",
      headers: {
        ...headerKunci(SUPABASE_KEY),
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(argumen),
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/* ── Jalur berkas (pengembangan luring) ──────────────────────────────────── */

interface HariBerkas {
  readonly tanggal: string;
  readonly kunjungan: number;
  readonly pembaca: readonly string[];
}

interface StoreBerkas {
  readonly version: 1;
  readonly hari: readonly HariBerkas[];
  readonly sejak: string;
}

interface AiBerkas {
  readonly at: string;
  readonly ok: boolean;
  readonly latencyMs: number | null;
  readonly quota: number | null;
}

interface StoreAi {
  readonly version: 1;
  readonly runs: readonly AiBerkas[];
}

const KOSONG: StoreBerkas = { version: 1, hari: [], sejak: "" };
const KOSONG_AI: StoreAi = { version: 1, runs: [] };
const SIMPAN_HARI = 400;
const SIMPAN_AI = 500;

async function catatBerkas(day: string, fingerprint: string): Promise<boolean> {
  let baru = false;
  await updateStore<StoreBerkas>("usage.json", KOSONG, (s) => {
    const hari = [...s.hari];
    const i = hari.findIndex((h) => h.tanggal === day);
    if (i === -1) {
      baru = true;
      hari.push({ tanggal: day, kunjungan: 1, pembaca: [fingerprint] });
    } else {
      const h = hari[i]!;
      baru = !h.pembaca.includes(fingerprint);
      hari[i] = {
        tanggal: h.tanggal,
        kunjungan: h.kunjungan + 1,
        pembaca: baru ? [...h.pembaca, fingerprint] : h.pembaca,
      };
    }
    return {
      version: 1,
      hari: hari.slice(-SIMPAN_HARI),
      sejak: s.sejak || new Date().toISOString(),
    };
  });
  return baru;
}

async function catatAiBerkas(run: AiBerkas): Promise<void> {
  await updateStore<StoreAi>("ai-runs.json", KOSONG_AI, (s) => ({
    version: 1,
    runs: [...s.runs, run].slice(-SIMPAN_AI),
  }));
}

function ringkasBerkas(
  store: StoreBerkas,
  ai: StoreAi,
  now = new Date(),
): RingkasanPemakaian {
  const hari = new Map(store.hari.map((h) => [h.tanggal, h]));
  const aiHari = new Map<string, { ok: number; gagal: number }>();
  for (const r of ai.runs) {
    const d = r.at.slice(0, 10);
    const cur = aiHari.get(d) ?? { ok: 0, gagal: 0 };
    if (r.ok) cur.ok += 1;
    else cur.gagal += 1;
    aiHari.set(d, cur);
  }

  const deret: {
    tanggal: string;
    kunjungan: number;
    pengunjung: number;
    ai: number;
    aiGagal: number;
  }[] = [];
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const h = hari.get(d);
    const a = aiHari.get(d) ?? { ok: 0, gagal: 0 };
    deret.push({
      tanggal: d,
      kunjungan: h?.kunjungan ?? 0,
      pengunjung: h?.pembaca.length ?? 0,
      ai: a.ok,
      aiGagal: a.gagal,
    });
  }

  const jumlah = (n: number, bidang: "kunjungan" | "pembaca") => {
    const today = now.toISOString().slice(0, 10);
    const irisan = deret.slice(-n).map((d) => hari.get(d.tanggal));
    if (bidang === "kunjungan")
      return irisan.reduce((a, x) => a + (x?.kunjungan ?? 0), 0);
    void today;
    return irisan.reduce((a, x) => a + (x?.pembaca.length ?? 0), 0);
  };

  const today = hariUTC(now);
  const kemarin = new Date(now.getTime() - 86_400_000)
    .toISOString()
    .slice(0, 10);
  const lat = ai.runs
    .filter((r) => r.latencyMs != null)
    .map((r) => r.latencyMs as number)
    .sort((a, b) => a - b);
  const p = (q: number): number | null =>
    lat.length === 0
      ? null
      : (lat[Math.min(lat.length - 1, Math.floor(q * lat.length))] ?? null);
  const kuota =
    [...ai.runs].reverse().find((r) => r.quota != null)?.quota ?? null;
  const aiTerakhir = ai.runs.filter(
    (r) => r.at > new Date(now.getTime() - 86_400_000).toISOString(),
  );

  return {
    sumber: "berkas",
    hariIni: {
      tanggal: today,
      kunjungan: hari.get(today)?.kunjungan ?? 0,
      pengunjung: hari.get(today)?.pembaca.length ?? 0,
      ai: aiHari.get(today)?.ok ?? 0,
    },
    kemarin: {
      kunjungan: hari.get(kemarin)?.kunjungan ?? 0,
      pengunjung: hari.get(kemarin)?.pembaca.length ?? 0,
    },
    tujuhHari: {
      kunjungan: jumlah(7, "kunjungan"),
      pengunjung: jumlah(7, "pembaca"),
    },
    tigaPuluhHari: {
      kunjungan: jumlah(30, "kunjungan"),
      pengunjung: jumlah(30, "pembaca"),
    },
    total: {
      kunjungan: store.hari.reduce((a, h) => a + h.kunjungan, 0),
      pengunjung: store.hari.reduce((a, h) => a + h.pembaca.length, 0),
    },
    deret,
    ai: {
      hariIni: aiHari.get(today)?.ok ?? 0,
      gagal24: aiTerakhir.filter((r) => !r.ok).length,
      sukses24: aiTerakhir.filter((r) => r.ok).length,
      latensiP50: p(0.5),
      latensiP95: p(0.95),
      kuotaTerakhir: kuota,
    },
  };
}

/* ── API publik ──────────────────────────────────────────────────────────── */

/**
 * Catat satu pembukaan aplikasi.
 *
 * Tidak pernah melempar: statistik tidak boleh dapat menjatuhkan aplikasi.
 * Nilai kembali menyatakan apakah catatan benar-benar tersimpan, sehingga
 * pemanggil dapat menjawab "dihitung: false" alih-alih berbohong.
 */
export async function catatKunjungan(input: {
  ip: string;
  ua: string;
  day?: string;
  pepper?: string;
}): Promise<{
  tersimpan: boolean;
  sumber: SumberTelemetri | null;
  pengunjungBaru: boolean;
}> {
  const day = input.day ?? hariUTC();
  const fingerprint = sidikPengunjung(day, input.ip, input.ua, input.pepper);
  const mode = modeTelemetri();

  if (mode !== "berkas") {
    const hasil = await rpc("nf_record_visit", {
      p_day: day,
      p_fingerprint: fingerprint,
    });
    if (hasil !== null) {
      const baru = Boolean(
        (hasil as { pengunjungBaru?: boolean })?.pengunjungBaru,
      );
      return { tersimpan: true, sumber: "supabase", pengunjungBaru: baru };
    }
    // Mode "supabase" tegas: kegagalan tidak boleh diam-diam jatuh ke berkas,
    // karena angka berkas akan tampak seperti angka seluruh pengguna.
    if (mode === "supabase")
      return { tersimpan: false, sumber: null, pengunjungBaru: false };
  }

  try {
    const baru = await catatBerkas(day, fingerprint);
    return { tersimpan: true, sumber: "berkas", pengunjungBaru: baru };
  } catch {
    return { tersimpan: false, sumber: null, pengunjungBaru: false };
  }
}

/** Catat satu panggilan pengenal tanaman. Tanpa foto, tanpa IP. */
export async function catatPanggilanAi(input: {
  ok: boolean;
  latencyMs: number;
  candidates: number | null;
  topScore: number | null;
  quotaRemaining: number | null;
  errorCode: string | null;
}): Promise<void> {
  const mode = modeTelemetri();
  if (mode !== "berkas") {
    const hasil = await rpc("nf_record_ai_run", {
      p_ok: input.ok,
      p_latency_ms: Math.round(input.latencyMs),
      p_candidates: input.candidates,
      p_top_score: input.topScore,
      p_quota_remaining: input.quotaRemaining,
      p_error_code: input.errorCode,
    });
    if (hasil !== null) return;
    if (mode === "supabase") return;
  }
  try {
    await catatAiBerkas({
      at: new Date().toISOString(),
      ok: input.ok,
      latencyMs: Math.round(input.latencyMs),
      quota: input.quotaRemaining,
    });
  } catch {
    /* Telemetri tidak boleh menjatuhkan permintaan pengguna. */
  }
}

/**
 * Ringkasan pemakaian untuk dashboard dan halaman statistik.
 *
 * `sumber` ikut dikembalikan dan WAJIB ditampilkan. Angka dari berkas lokal
 * hanya mewakili mesin itu sendiri; menyajikannya sebagai "pengguna
 * aplikasi" adalah kebohongan yang pernah terjadi dan tidak boleh terulang.
 */
export async function ringkasanPemakaian(
  hari = 30,
): Promise<RingkasanPemakaian> {
  const mode = modeTelemetri();
  if (mode !== "berkas") {
    const hasil = await rpc("nf_usage_summary", { p_days: hari }, 4000);
    if (hasil && typeof hasil === "object") {
      return {
        ...(hasil as Omit<RingkasanPemakaian, "sumber">),
        sumber: "supabase",
      };
    }
    if (mode === "supabase") {
      throw new Error("ringkasan pemakaian tidak dapat dibaca dari Supabase");
    }
  }
  const [store, ai] = await Promise.all([
    readStore<StoreBerkas>("usage.json", KOSONG),
    readStore<StoreAi>("ai-runs.json", KOSONG_AI),
  ]);
  return ringkasBerkas(store, ai);
}
