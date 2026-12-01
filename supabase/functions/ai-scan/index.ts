// =============================================================================
// NUSAFLORA OS — Edge Function: ai-scan
// 7 Agen AI Herba-Scan: identifikasi + filter klaim + cek interaksi + audit.
// -----------------------------------------------------------------------------
// Filosofi: AI tidak boleh mengarang. Agen hanya boleh menjawab dari Codex
// (flora_taxa + citations). Bila model visi belum dikonfigurasi, fungsi tetap
// menjawab jujur dengan mode "demo" dan confidence rendah — tidak mengaku akurat.
//
// Request (POST JSON):
//   { image_base64?: string, image_sha256?: string, hint?: string, drug?: string }
//
// Env opsional untuk visi (OpenAI-compatible):
//   VISION_API_URL, VISION_API_KEY, VISION_MODEL
//
// Deploy:
//   supabase functions deploy ai-scan --no-verify-jwt
// =============================================================================

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";

const VISION_API_URL = Deno.env.get("VISION_API_URL") ?? "";
const VISION_API_KEY = Deno.env.get("VISION_API_KEY") ?? "";
const VISION_MODEL = Deno.env.get("VISION_MODEL") ?? "gpt-4o-mini";

const DISCLAIMER =
  "Informasi edukasi, bukan pengganti diagnosis dokter. Konsultasikan ke tenaga kesehatan.";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

const HEADERS = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  "Content-Type": "application/json",
};

type Flora = {
  id: string;
  scientific_name: string;
  common_name: string;
  local_names: string[] | null;
  family: string;
  genus: string;
  kingdoms: string[] | null;
  life_form: string | null;
  habitat: string | null;
  distribution: string[] | null;
  conservation: string | null;
  endemic: boolean;
  protected_id: boolean;
  parts_used: string[] | null;
  preparations: string[] | null;
  dose_note: string | null;
  claim_allowed: string | null;
  contraindications: string[] | null;
  interaction_summary: string | null;
  toxic: boolean;
  verified: boolean;
  version: string | null;
};

type AgentReport = {
  agent: string;
  status: "ok" | "warn" | "block";
  note: string;
};

const PROHIBITED_CLAIM =
  /(menyembuhkan|mengobati|melenyapkan penyakit|antikanker|kemoterapi|menggantikan obat|menurunkan kolesterol tinggi|mengatasi diabetes|obat segala penyakit)/i;
const HOAX_MARKERS =
  /(100%\s*(ampuh|sembuh|manjur)|ajaib|tanpa efek samping|langsung sembuh|dijamin sembuh|menyembuhkan total)/i;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function rest(path: string) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`REST ${path} -> ${res.status} ${await res.text()}`);
  return res.json();
}

async function rpc(name: string, args: Record<string, unknown>) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: HEADERS,
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`RPC ${name} -> ${res.status} ${await res.text()}`);
  return res.json();
}

async function logRun(run: {
  mode: string;
  subject: string | null;
  agents: AgentReport[];
  verdict: string;
  confidence: number;
  blocked: boolean;
}) {
  try {
    const rows = await (await fetch(`${SUPABASE_URL}/rest/v1/agent_runs`, {
      method: "POST",
      headers: { ...HEADERS, Prefer: "return=representation" },
      body: JSON.stringify(run),
    })).json();
    return Array.isArray(rows) ? rows[0]?.id ?? null : null;
  } catch (_e) {
    return null; // audit log tidak boleh mematikan layanan
  }
}

/** Identifikasi via model visi (opsional). Mengembalikan nama ilmiah + skor. */
async function visionIdentify(imageBase64: string): Promise<
  { scientific_name: string; confidence: number } | null
> {
  if (!VISION_API_URL || !VISION_API_KEY) return null;
  try {
    const res = await fetch(VISION_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${VISION_API_KEY}`,
      },
      body: JSON.stringify({
        model: VISION_MODEL,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Kamu ahli botani Indonesia. Balas JSON {\"scientific_name\": string, \"confidence\": number 0..1, \"alternatives\": string[]}. Jika tidak yakin, confidence < 0.4 dan scientific_name kosong.",
          },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
              },
              { type: "text", text: "Identifikasi tanaman obat Indonesia pada gambar ini." },
            ],
          },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content ?? "{}";
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!parsed?.scientific_name) return null;
    return {
      scientific_name: String(parsed.scientific_name),
      confidence: Math.max(0, Math.min(1, Number(parsed.confidence ?? 0.5))),
    };
  } catch (_e) {
    return null;
  }
}

async function pickDemoFlora(imageSha: string, hint?: string): Promise<Flora | null> {
  const pool: Flora[] = await rest(
    "flora_taxa?select=*&verified=eq.true&order=id.asc&limit=200",
  );
  if (!pool.length) return null;
  if (hint && hint.trim()) {
    const q = hint.trim().toLowerCase();
    const hit = pool.find(
      (f) =>
        f.common_name.toLowerCase().includes(q) ||
        f.scientific_name.toLowerCase().includes(q) ||
        (f.local_names ?? []).some((n) => n.toLowerCase().includes(q)),
    );
    // Hint yang tidak ada di Codex TIDAK boleh diganti flora lain — lebih baik
    // menjawab "tidak dikenali" daripada menampilkan tanaman yang salah.
    return hit ?? null;
  }
  // Mode demo: pilihan deterministik dari hash agar hasil stabil, bukan acak.
  const seed = Number.parseInt(imageSha.slice(0, 8), 16);
  const idx = Number.isNaN(seed) ? 0 : seed % pool.length;
  return pool[idx];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);

  // GET tanpa parameter = health check.
  // GET ?selftest=<nama tanaman> = uji pipeline 7 agen tanpa menulis audit log.
  let selfTest = false;
  let body: Record<string, unknown> = {};

  if (req.method === "GET") {
    const hintParam = url.searchParams.get("selftest");
    if (!hintParam) {
      return json({
        service: "nusaflora-ai-scan",
        version: "1.0.0",
        vision_configured: Boolean(VISION_API_URL && VISION_API_KEY),
        agents: [
          "BotaniVision",
          "Farmakologi",
          "Toksikologi",
          "Regulasi BPOM",
          "Formulasi",
          "Bahasa Budaya",
          "Detektor Hoax",
        ],
      });
    }
    selfTest = true;
    body = { hint: hintParam, drug: url.searchParams.get("drug") ?? "" };
  } else {
    try {
      body = await req.json();
    } catch (_e) {
      return json({ error: "Body harus JSON" }, 400);
    }
  }

  const imageBase64 = typeof body.image_base64 === "string" ? body.image_base64 : "";
  const hint = typeof body.hint === "string" ? body.hint : "";
  const drug = typeof body.drug === "string" ? body.drug : "";

  let imageSha = typeof body.image_sha256 === "string" ? body.image_sha256 : "";
  if (!imageSha && imageBase64) imageSha = await sha256Hex(imageBase64);
  if (!imageSha && !hint) {
    return json({ error: "Kirim image_base64 atau hint nama tanaman." }, 400);
  }

  // ---------------------------------------------------------------------------
  // AGEN 1 — BOTANIVISION
  // ---------------------------------------------------------------------------
  const agents: AgentReport[] = [];
  let flora: Flora | null = null;
  let confidence = 0;
  let mode: "vision" | "demo" = "demo";

  const vision = imageBase64 ? await visionIdentify(imageBase64) : null;
  if (vision) {
    mode = "vision";
    confidence = vision.confidence;
    const byName: Flora[] = await rest(
      `flora_taxa?select=*&scientific_name=ilike.${encodeURIComponent(vision.scientific_name)}&limit=1`,
    );
    flora = byName[0] ?? null;
    agents.push({
      agent: "BotaniVision",
      status: flora ? (confidence >= 0.6 ? "ok" : "warn") : "warn",
      note: flora
        ? `Model visi: ${vision.scientific_name} (keyakinan ${(confidence * 100).toFixed(0)}%)`
        : `Model visi menebak ${vision.scientific_name}, tetapi tidak ada di Codex — hasil diabaikan.`,
    });
  } else {
    flora = await pickDemoFlora(imageSha || hint, hint);
    confidence = hint ? 0.45 : 0.3;
    agents.push({
      agent: "BotaniVision",
      status: "warn",
      note: VISION_API_URL
        ? "Model visi gagal dijawab; memakai kandidat Codex."
        : "MODE DEMO — model visi belum dikonfigurasi. Kandidat dipilih dari Codex, bukan dari gambar. Konfirmasi manual wajib.",
    });
  }

  if (!flora) {
    const verdict = "BLOKIR";
    const runId = selfTest ? null : await logRun({
      mode: "scan",
      subject: imageSha ? `sha256:${imageSha.slice(0, 16)}` : hint,
      agents,
      verdict,
      confidence,
      blocked: true,
    });
    return json({
      mode,
      confidence,
      verdict,
      blocked: true,
      run_id: runId,
      agents,
      species: null,
      message: hint
        ? `Tanaman "${hint}" tidak ada di Codex. Coba nama lain atau foto ulang.`
        : "Tanaman tidak dikenali di Codex. Coba foto lebih jelas atau cari nama tanaman.",
      disclaimer: DISCLAIMER,
    });
  }

  // ---------------------------------------------------------------------------
  // AGEN 2 — FARMAKOLOGI
  // ---------------------------------------------------------------------------
  const claim = (flora.claim_allowed ?? "").trim();
  agents.push({
    agent: "Farmakologi",
    status: claim ? "ok" : "warn",
    note: claim
      ? `Klaim yang diizinkan: "${claim}"`
      : "Belum ada klaim terverifikasi; agen menolak memberi klaim manfaat.",
  });

  // ---------------------------------------------------------------------------
  // AGEN 3 — TOKSIKOLOGI
  // ---------------------------------------------------------------------------
  const toxNotes: string[] = [];
  if (flora.toxic) toxNotes.push("Status Codex: TOKSIK / tidak untuk konsumsi.");
  if ((flora.contraindications ?? []).length) {
    toxNotes.push(`Kontraindikasi: ${(flora.contraindications ?? []).join(", ")}.`);
  }
  agents.push({
    agent: "Toksikologi",
    status: flora.toxic ? "block" : "ok",
    note: toxNotes.length ? toxNotes.join(" ") : "Tidak ada catatan toksisitas pada Codex untuk dosis wajar.",
  });

  // ---------------------------------------------------------------------------
  // AGEN 4 — REGULASI BPOM (claim guard)
  // ---------------------------------------------------------------------------
  const claimViolations: string[] = [];
  if (!flora.verified) claimViolations.push("Entri flora belum terverifikasi kurator.");
  if (flora.toxic) claimViolations.push("Flora toksik tidak boleh diberi klaim manfaat.");
  if (claim && PROHIBITED_CLAIM.test(claim)) {
    claimViolations.push("Klaim mengandung kata terapi penyakit (melanggar batas klaim OHT).");
  }
  agents.push({
    agent: "Regulasi BPOM",
    status: claimViolations.length ? "block" : "ok",
    note: claimViolations.length
      ? claimViolations.join(" ")
      : "Klaim sesuai batas OHT (FHI/BPOM); tidak ada klaim penyakit.",
  });

  // ---------------------------------------------------------------------------
  // AGEN 5 — FORMULASI
  // ---------------------------------------------------------------------------
  agents.push({
    agent: "Formulasi",
    status: (flora.preparations ?? []).length ? "ok" : "warn",
    note: (flora.preparations ?? []).length
      ? `Sediaan tercatat: ${(flora.preparations ?? []).join(", ")}. ${flora.dose_note ?? ""}`.trim()
      : "Belum ada data sediaan/dosis; jangan menyarankan resep.",
  });

  // ---------------------------------------------------------------------------
  // AGEN 6 — BAHASA BUDAYA
  // ---------------------------------------------------------------------------
  agents.push({
    agent: "Bahasa Budaya",
    status: "ok",
    note: `Nama lokal: ${(flora.local_names ?? []).join(", ") || "-"} · Kingdom: ${(flora.kingdoms ?? []).join(", ") || "-"}.`,
  });

  // ---------------------------------------------------------------------------
  // AGEN 7 — DETEKTOR HOAX
  // ---------------------------------------------------------------------------
  const hoaxHit = HOAX_MARKERS.test(`${claim} ${flora.interaction_summary ?? ""}`);
  agents.push({
    agent: "Detektor Hoax",
    status: hoaxHit ? "block" : "ok",
    note: hoaxHit
      ? "Frasa berlebihan (100% ampuh / tanpa efek samping) terdeteksi — klaim diblokir."
      : "Tidak ada pola hoax pada teks klaim.",
  });

  // ---------------------------------------------------------------------------
  // Interaksi obat (opsional)
  // ---------------------------------------------------------------------------
  let interaction: Record<string, unknown> | null = null;
  if (drug.trim()) {
    try {
      interaction = await rpc("codex_interaction", {
        p_flora_id: flora.id,
        p_drug: drug.trim(),
      });
    } catch (_e) {
      interaction = null;
    }
  }

  // ---------------------------------------------------------------------------
  // VERDICT
  // ---------------------------------------------------------------------------
  const blocked = claimViolations.length > 0 || hoaxHit || flora.toxic;
  const interactionLevel = String(interaction?.level ?? "");
  let verdict: "HIJAU" | "KUNING" | "MERAH" | "BLOKIR" = "HIJAU";
  if (flora.toxic || interactionLevel === "MERAH") verdict = "MERAH";
  else if (blocked) verdict = "BLOKIR";
  else if (interactionLevel === "KUNING" || !flora.verified) verdict = "KUNING";

  const runId = selfTest
    ? null
    : await logRun({
        mode: "scan",
        subject: flora.id,
        agents,
        verdict,
        confidence,
        blocked,
      });

  return json({
    mode,
    confidence: Number(confidence.toFixed(2)),
    needs_manual_confirmation: mode === "demo" || confidence < 0.6,
    verdict,
    blocked,
    claim_blocked: blocked,
    run_id: runId,
    species: {
      species_id: flora.id,
      common_name: flora.common_name,
      scientific_name: flora.scientific_name,
      family: flora.family,
      kingdoms: flora.kingdoms ?? [],
      toxic: flora.toxic,
      verified: flora.verified,
      conservation: flora.conservation,
      protected_id: flora.protected_id,
      parts_used: flora.parts_used ?? [],
      preparations: flora.preparations ?? [],
      local_names: flora.local_names ?? [],
    },
    claim_allowed: blocked ? null : claim,
    claim_note: blocked
      ? "Klaim manfaat diblokir oleh Agen Regulasi/Detektor Hoax. Jangan gunakan klaim ini."
      : claim || "Tidak ada klaim manfaat yang diizinkan.",
    agents,
    interaction,
    citations: await (async () => {
      try {
        const detail = await rpc("codex_detail", { p_id: flora.id });
        return detail?.citations ?? [];
      } catch (_e) {
        return [];
      }
    })(),
    disclaimer: DISCLAIMER,
  });
});
