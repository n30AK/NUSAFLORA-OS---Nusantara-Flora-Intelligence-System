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
  process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "") ?? "https://emewanoimhpualuegduw.supabase.co";

export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "sb_publishable_sf2yewihT9pTPbAMdPYBZQ_EALPTvk_";

export const CODEX_LIVE = process.env.NEXT_PUBLIC_CODEX_LIVE !== "0";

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
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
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
  if (!CODEX_LIVE) return { ok: false, data: null, error: "CODEX_LIVE=0", source: "mirror" };
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/codex_stats`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
      },
      body: "{}",
      next: { revalidate: 120 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { ok: false, data: null, error: `HTTP ${res.status}`, source: "mirror" };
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
