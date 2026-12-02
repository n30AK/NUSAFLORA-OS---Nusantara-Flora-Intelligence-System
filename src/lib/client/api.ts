/** Typed browser fetch helper for the NUSAFLORA API envelope. */

export interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: { code: string; message: string; details: string[] };
  meta?: { requestId: string; version: string };
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly details: readonly string[] = [],
    readonly status = 0,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      signal: AbortSignal.timeout(20_000),
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "Tidak dapat terhubung ke server. Periksa koneksi Anda.",
      "NETWORK",
    );
  }
  const envelope = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !envelope?.ok || envelope.data === undefined) {
    throw new ApiError(
      envelope?.error?.message ?? `Permintaan gagal (${res.status}).`,
      envelope?.error?.code ?? "HTTP_ERROR",
      envelope?.error?.details ?? [],
      res.status,
    );
  }
  return envelope.data;
}

export async function apiGet<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      signal: AbortSignal.timeout(20_000),
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server.", "NETWORK");
  }
  const envelope = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !envelope?.ok || envelope.data === undefined) {
    throw new ApiError(
      envelope?.error?.message ?? `Permintaan gagal (${res.status}).`,
      envelope?.error?.code ?? "HTTP_ERROR",
    );
  }
  return envelope.data;
}

