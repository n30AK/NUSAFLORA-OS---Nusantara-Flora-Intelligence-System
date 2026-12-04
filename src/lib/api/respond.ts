import { NextResponse } from "next/server";
import { ZodError } from "zod";

/**
 * Standard API envelope: { ok, data | error, meta }.
 * Every route writes through this so clients get predictable shapes and no
 * internal details leak (stack traces, paths, driver errors).
 */

export interface ApiMeta {
  readonly requestId: string;
  readonly tookMs: number;
  readonly version: string;
}

export function ok<T>(
  data: T,
  init?: { status?: number; headers?: HeadersInit },
) {
  const started = performance.now();
  const requestId = crypto.randomUUID();
  const meta: ApiMeta = {
    requestId,
    tookMs: Number((performance.now() - started).toFixed(2)),
    version: "v1",
  };
  return NextResponse.json(
    { ok: true, data, meta: { ...meta, tookMs: 0 } },
    { status: init?.status ?? 200, headers: init?.headers },
  );
}

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  /*
   * UNAUTHORIZED dibedakan dari FORBIDDEN dan itu bukan nitpik: dashboard
   * admin memakai keduanya untuk hal berbeda. 401 = "belum masuk" (klien
   * harus menampilkan formulir), 403 = "sudah masuk tapi perannya tidak
   * cukup" (klien harus menampilkan pesan, bukan formulir). Menyatukannya
   * membuat dashboard menampilkan formulir masuk berulang kali kepada orang
   * yang sebenarnya sudah masuk tetapi hanya berperan pembaca.
   */
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "SCAN_UNREADABLE"
  /*
   * Kode khusus layanan pengenal (Pl@ntNet). Dibedakan dari INTERNAL karena
   * masing-masing menuntut tindakan berbeda: NOT_CONFIGURED diperbaiki oleh
   * pemilik aplikasi (rahasia), QUOTA_EXCEEDED oleh waktu (kuota harian),
   * NOT_IDENTIFIED oleh pengguna (foto lebih jelas).
   */
  | "NOT_CONFIGURED"
  | "QUOTA_EXCEEDED"
  | "NOT_IDENTIFIED"
  | "UPSTREAM_UNAVAILABLE"
  | "INTERNAL";

const STATUS: Record<ApiErrorCode, number> = {
  BAD_REQUEST: 400,
  VALIDATION_ERROR: 422,
  NOT_FOUND: 404,
  UNSUPPORTED_MEDIA_TYPE: 415,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  SCAN_UNREADABLE: 422,
  NOT_CONFIGURED: 503,
  QUOTA_EXCEEDED: 429,
  NOT_IDENTIFIED: 422,
  UPSTREAM_UNAVAILABLE: 502,
  INTERNAL: 500,
};

export function fail(
  code: ApiErrorCode,
  message: string,
  details?: readonly string[],
): NextResponse {
  return NextResponse.json(
    {
      ok: false,
      error: { code, message, details: details ?? [] },
      meta: { requestId: crypto.randomUUID(), tookMs: 0, version: "v1" },
    },
    { status: STATUS[code] },
  );
}

export function fromZod(err: ZodError): NextResponse {
  return fail(
    "VALIDATION_ERROR",
    "Data permintaan tidak valid.",
    err.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`),
  );
}

/** Wrap a route body: converts thrown errors into safe envelopes. */
export async function handle(
  fn: () => Promise<NextResponse>,
): Promise<NextResponse> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof ZodError) return fromZod(err);
    if (err instanceof Error && err.name === "PayloadTooLarge") {
      return fail("PAYLOAD_TOO_LARGE", "Ukuran gambar melebihi batas 6 MB.");
    }
    // Deliberately log server-side only; client receives a generic message.
    console.error("[api] unhandled", err);
    return fail(
      "INTERNAL",
      "Terjadi kesalahan pada server. Silakan coba lagi.",
    );
  }
}

/** Naive in-memory rate limiter (per process). Documented limitation. */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  key: string,
  { limit = 30, windowMs = 60_000 }: { limit?: number; windowMs?: number } = {},
): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export function parseLimit(
  value: string | null,
  fallback = 20,
  max = 50,
): number {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(n, max);
}
