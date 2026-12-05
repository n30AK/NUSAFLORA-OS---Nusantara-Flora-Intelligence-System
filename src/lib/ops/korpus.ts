/**
 * NUSAFLORA OS — korpus yang dapat disunting dari dashboard.
 *
 * ── SUPABASE SEBAGAI LAPISAN UBAH, BUKAN SUMBER UTAMA ─────────────────────
 * Isi korpus yang sebenarnya tetap di `codex/*.ts` — berkas yang dapat
 * diaudit lewat Git, dan yang tetap ada bila basis data tidak terjangkau.
 * Tabel `flora_taxa` di Supabase menyimpan versi yang MENIMPA entri kode.
 *
 * Keputusan ini punya satu konsekuensi yang penting dan disengaja:
 * **aplikasi tidak pernah kosong.** Bila Supabase mati, pembaca tetap melihat
 * korpus lengkap dari kode. Yang mereka kehilangan hanyalah suntingan terakhir.
 *
 * ── MENGAPA MENIMPA, BUKAN MENGGANTI ──────────────────────────────────────
 * Mengganti seluruh korpus dari basis data berarti satu kegagalan jaringan
 * mengubah aplikasi menjadi halaman kosong. Menimpa per-id berarti kegagalan
 * jaringan mengembalikan aplikasi ke versi yang disepakati di Git.
 *
 * ── BATAS YANG DIPEGANG DI SINI ───────────────────────────────────────────
 * Tiga bidang tidak dapat diubah dari dashboard, dan alasannya bukan teknis:
 *   · `id`        — identitas entri; mengubahnya memutus tautan dan sitasi.
 *   · `verified`  — status verifikasi hanya naik lewat peninjauan sitasi.
 *   · `version`   — dinaikkan otomatis, bukan diketik manusia.
 *
 * Suntingan yang menyentuh `claimAllowed` atau menghapus sitasi akan
 * menghasilkan temuan dari agen Korpus — dan itu memang tujuannya: editor
 * tidak boleh menjadi jalan pintas melewati penjagaan ilmiah.
 */
import { FLORA, FLORA_BY_ID, type FloraTaxon } from "@/lib/codex/flora";
import { modeRepo, sb, sbTulis } from "@/lib/ops/repo";

/** Bidang yang boleh diubah dari dashboard. Daftar TERTUTUP. */
export const BIDANG_TERSUNTING = [
  "scientificName",
  "commonName",
  "localNames",
  "family",
  "genus",
  "kingdoms",
  "lifeForm",
  "habitat",
  "distribution",
  "conservation",
  "endemic",
  "protectedId",
  "morphology",
  "partsUsed",
  "preparations",
  "doseNote",
  "claimAllowed",
  "contraindications",
  "interactionSummary",
  "toxic",
] as const;

export type BidangTersunting = (typeof BIDANG_TERSUNTING)[number];

/** Satu entri yang disunting, sebagaimana datang dari dashboard. */
export interface SuntinganFlora {
  readonly id: string;
  readonly bidang: Partial<Pick<FloraTaxon, BidangTersunting>>;
  readonly oleh?: string;
  readonly pada?: string;
}

/* ── Pemetaan kolom ──────────────────────────────────────────────────────── */

const KOLOM: Readonly<Record<BidangTersunting, string>> = {
  scientificName: "scientific_name",
  commonName: "common_name",
  localNames: "local_names",
  family: "family",
  genus: "genus",
  kingdoms: "kingdoms",
  lifeForm: "life_form",
  habitat: "habitat",
  distribution: "distribution",
  conservation: "conservation",
  endemic: "endemic",
  protectedId: "protected_id",
  morphology: "morphology",
  partsUsed: "parts_used",
  preparations: "preparations",
  doseNote: "dose_note",
  claimAllowed: "claim_allowed",
  contraindications: "contraindications",
  interactionSummary: "interaction_summary",
  toxic: "toxic",
};

interface BarisFlora {
  readonly id: string;
  readonly scientific_name?: string;
  readonly common_name?: string;
  readonly local_names?: string[];
  readonly family?: string;
  readonly genus?: string;
  readonly kingdoms?: string[];
  readonly life_form?: string;
  readonly habitat?: string;
  readonly distribution?: string[];
  readonly conservation?: string;
  readonly endemic?: boolean;
  readonly protected_id?: boolean;
  readonly morphology?: Record<string, string>;
  readonly parts_used?: string[];
  readonly preparations?: string[];
  readonly dose_note?: string;
  readonly claim_allowed?: string;
  readonly contraindications?: string[];
  readonly interaction_summary?: string;
  readonly toxic?: boolean;
  readonly verified?: boolean;
  readonly version?: string;
  readonly created_at?: string;
}

function dariBaris(b: BarisFlora, dasar: FloraTaxon): FloraTaxon {
  return {
    ...dasar,
    scientificName: b.scientific_name ?? dasar.scientificName,
    commonName: b.common_name ?? dasar.commonName,
    localNames: b.local_names ?? dasar.localNames,
    family: b.family ?? dasar.family,
    genus: b.genus ?? dasar.genus,
    kingdoms: (b.kingdoms as FloraTaxon["kingdoms"]) ?? dasar.kingdoms,
    lifeForm: b.life_form ?? dasar.lifeForm,
    habitat: b.habitat ?? dasar.habitat,
    distribution: b.distribution ?? dasar.distribution,
    conservation:
      (b.conservation as FloraTaxon["conservation"]) ?? dasar.conservation,
    endemic: b.endemic ?? dasar.endemic,
    protectedId: b.protected_id ?? dasar.protectedId,
    morphology: b.morphology ?? dasar.morphology,
    partsUsed: b.parts_used ?? dasar.partsUsed,
    preparations: b.preparations ?? dasar.preparations,
    doseNote: b.dose_note ?? dasar.doseNote,
    claimAllowed: b.claim_allowed ?? dasar.claimAllowed,
    contraindications: b.contraindications ?? dasar.contraindications,
    interactionSummary: b.interaction_summary ?? dasar.interactionSummary,
    toxic: b.toxic ?? dasar.toxic,
  };
}

/* ── Baca ────────────────────────────────────────────────────────────────── */

/**
 * Korpus yang dipakai aplikasi: kode, dengan suntingan basis data di atasnya.
 *
 * Hanya entri yang ID-nya ada di kode yang diterima. Baris yatim di basis
 * data (entri yang dihapus dari kode) diabaikan, bukan ditampilkan — kalau
 * tidak, dashboard dapat menghidupkan kembali entri yang sengaja dibuang
 * lewat Git, dan riwayat korpus menjadi tidak dapat dipercaya.
 */
export async function bacaKorpus(
  dasar: readonly FloraTaxon[] = FLORA,
): Promise<{
  readonly flora: readonly FloraTaxon[];
  readonly sumber: "supabase" | "kode";
  readonly disunting: number;
}> {
  if (modeRepo() !== "supabase") {
    return { flora: dasar, sumber: "kode", disunting: 0 };
  }

  const rows = await sb<BarisFlora[]>("flora_taxa?select=*&limit=500").catch(
    () => null,
  );

  /* `null` = gagal membaca, bukan "tidak ada suntingan". Bedanya penting:
     yang pertama harus jatuh ke kode, dan jumlah suntingan tidak boleh
     dilaporkan sebagai nol. */
  if (rows === null) return { flora: dasar, sumber: "kode", disunting: 0 };

  const peta = new Map(rows.map((r) => [r.id, r]));
  let disunting = 0;
  const flora = dasar.map((f) => {
    const b = peta.get(f.id);
    if (!b) return f;
    disunting += 1;
    return dariBaris(b, f);
  });

  return { flora, sumber: "supabase", disunting };
}

/* ── Tulis ───────────────────────────────────────────────────────────────── */

export interface HasilSunting {
  readonly ok: boolean;
  readonly id: string;
  readonly bidangDiubah: readonly string[];
  readonly galat: string | null;
}

/**
 * Menyimpan satu suntingan flora.
 *
 * Menolak dengan `galat` yang jelas — bukan melempar, dan bukan diam — bila:
 *   · entri tidak ada di kode (tidak boleh membuat entri baru dari dashboard:
 *     setiap spesies wajib punya monograf dan sitasi di Git lebih dulu);
 *   · bidang di luar daftar tertutup;
 *   · nilai kosong pada bidang yang wajib.
 */
export async function simpanFlora(
  suntingan: SuntinganFlora,
  oleh: string,
): Promise<HasilSunting> {
  const dasar = FLORA_BY_ID[suntingan.id];
  if (!dasar) {
    return {
      ok: false,
      id: suntingan.id,
      bidangDiubah: [],
      galat:
        "Spesies tidak ada di korpus kode. Tambahkan monograf dan sitasinya lewat Git lebih dulu — dashboard tidak membuat entri baru.",
    };
  }

  const isi: Record<string, unknown> = {};
  const diubah: string[] = [];

  for (const [k, v] of Object.entries(suntingan.bidang)) {
    if (!(BIDANG_TERSUNTING as readonly string[]).includes(k)) {
      return {
        ok: false,
        id: suntingan.id,
        bidangDiubah: [],
        galat: `Bidang "${k}" tidak boleh diubah dari dashboard.`,
      };
    }
    if (v === undefined) continue;
    /* Teks wajib tidak boleh dikosongkan. Nilai kosong yang tersimpan akan
       tampil sebagai kolom hilang di halaman publik. */
    if (typeof v === "string" && v.trim() === "") {
      return {
        ok: false,
        id: suntingan.id,
        bidangDiubah: [],
        galat: `Bidang "${k}" tidak boleh dikosongkan.`,
      };
    }
    isi[KOLOM[k as BidangTersunting]] = v;
    diubah.push(k);
  }

  if (diubah.length === 0) {
    return { ok: true, id: suntingan.id, bidangDiubah: [], galat: null };
  }

  const version = `sunting-${new Date().toISOString().slice(0, 19)}`;
  isi.version = version;
  isi.created_at = new Date().toISOString();

  if (modeRepo() === "supabase") {
    /*
     * Baris mungkin belum ada untuk entri yang selama ini hanya ada di kode.
     * `merge-duplicates` membuat atau memperbarui tanpa perlu membaca dulu —
     * dan tanpa jendela balapan antara "cek ada" dan "tulis".
     */
    const ok = await sbTulis("flora_taxa?on_conflict=id", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: JSON.stringify({ id: suntingan.id, ...isi }),
    });
    if (!ok) {
      return {
        ok: false,
        id: suntingan.id,
        bidangDiubah: diubah,
        galat:
          "Basis data menolak penyimpanan. Periksa apakah kunci server masih berlaku.",
      };
    }
  } else {
    return {
      ok: false,
      id: suntingan.id,
      bidangDiubah: diubah,
      galat:
        "Menyunting korpus memerlukan basis data. Jalur berkas tidak menyimpan suntingan korpus — dan itu disengaja: suntingan yang hilang pada penerapan berikutnya lebih berbahaya daripada tidak bisa menyunting.",
    };
  }

  /* Jejak suntingan ditulis terpisah dari tabel flora, sehingga pertanyaan
     "siapa mengubah apa dan kapan" dapat dijawab tanpa membedah riwayat Git. */
  await sbTulis("ops_actions", {
    method: "POST",
    prefer: "return=minimal",
    body: JSON.stringify({
      kind: "sunting-flora",
      mode: "manual",
      actor: oleh,
      ok: true,
      summary: `Suntingan korpus ${suntingan.id}: ${diubah.join(", ")}`,
      output: JSON.stringify({ bidang: diubah, version }),
      finished_at: new Date().toISOString(),
    }),
  }).catch(() => false);

  return { ok: true, id: suntingan.id, bidangDiubah: diubah, galat: null };
}

/** Daftar spesies yang BISA disunting (semua yang ada di kode). */
export function daftarSpesiesTersunting(): readonly {
  id: string;
  scientificName: string;
  commonName: string;
  conservation: string;
  sitasi: number;
}[] {
  return FLORA.map((f) => ({
    id: f.id,
    scientificName: f.scientificName,
    commonName: f.commonName,
    conservation: f.conservation,
    sitasi: f.citationIds.length,
  }));
}
