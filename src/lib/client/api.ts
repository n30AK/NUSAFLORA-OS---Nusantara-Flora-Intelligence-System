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
    res = await fetch(path, { headers: { Accept: "application/json" } });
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

/** Convert a File to base64 (no data-URL prefix) after client-side size checks. */
export async function fileToBase64(file: File, maxBytes = 6 * 1024 * 1024): Promise<string> {
  if (file.size > maxBytes) {
    throw new ApiError(
      `Ukuran foto melebihi ${Math.round(maxBytes / 1024 / 1024)} MB. Kompres atau pilih foto lain.`,
      "PAYLOAD_TOO_LARGE",
    );
  }
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    throw new ApiError("Format foto harus JPEG, PNG, atau WebP.", "UNSUPPORTED_MEDIA_TYPE");
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new ApiError("Gagal membaca berkas.", "FILE_READ"));
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  });
  const idx = dataUrl.indexOf(",");
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}
